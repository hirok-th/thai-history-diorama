"""Story-timed effects, matching the approved stereo mix. Import into each episode's score."""
import argparse
import json
import math
from pathlib import Path

PROFILE = json.loads((Path(__file__).resolve().parents[1]/'assets/korea-v3.json').read_text(encoding='utf-8-sig'))
SOUND = PROFILE['style']['sound']
RATE = PROFILE['audio']['sample_rate']


def step_time(scene_start, start, end, speed=1., lead_in=.0541):
    """Return sample start in seconds. The bundled step has a 54.1 ms attack."""
    if not (0 <= start < end and speed > 0 and lead_in >= 0):
        raise ValueError("Invalid stride or sample speed")
    return max(0., scene_start + start + SOUND['step_contact'] * (end-start) - lead_in/speed)


def verify(cues, seconds):
    """Validate [onset_seconds, name, gain, pan] events, independent of mix order."""
    if not (math.isfinite(seconds) and seconds > 0 and isinstance(cues, list)):
        raise ValueError("Supply a cue array and positive duration")
    audible = set()
    for i, cue in enumerate(cues, 1):
        if not isinstance(cue, (tuple,list)) or len(cue) != 4:
            raise ValueError(f"Expected time, effect, gain and pan at cue {i}")
        t, name, gain, pan = cue
        if not (isinstance(name, str) and name.strip() and
                all(isinstance(x,(float,int)) and math.isfinite(x) for x in (t,gain,pan)) and
                0 <= t < seconds and gain >= 0 and -1 <= pan <= 1):
            raise ValueError(f"Invalid timing, effect, gain or stereo pan at cue {i}")
        if gain and name.strip().lower() not in ('music','silence','voice'):
            audible.add(name.strip())
    if not audible:
        raise ValueError("No audible story effects in the cue list")
    return sorted(audible)


def place(bed, mono, t, name, gain, pan, log, rate=RATE):
    """Add a mono effect to an existing floating-point stereo bed and log its cue."""
    import numpy as np
    verify([[t, name, gain, pan]], len(bed)/rate)
    offset = round(t*rate)
    y = np.asarray(mono[:len(bed)-offset], dtype='f')
    if not y.size or y.ndim != 1 or not np.isfinite(y).all() or not np.any(y):
        raise ValueError(f"Missing or silent mono sample for {name}")
    for i, side in enumerate((-1,1)):
        bed[offset:offset+len(y),i] += y * (gain * math.sqrt(1+side*pan))
    log.append([t,name,gain,pan])


def mix_voice(voice, bed, rate=RATE):
    """Duck music and effects under the mono narrator. Update the stereo bed in place."""
    import numpy as np
    if bed.shape != (len(voice),2) or voice.ndim != 1 or not len(voice):
        raise ValueError("Use equal-length mono dialogue and stereo bed")
    window = round(rate*SOUND['window_ms']/1000)
    for j in range(0,len(voice),rate*10):
        block = slice(j,j+rate*10)
        spoken = voice[block]
        pad = (-len(spoken)) % window
        padded = np.pad(spoken, (0,pad)) if pad else spoken
        rms = np.sqrt(np.mean(padded.reshape(-1,window)**2,axis=1))
        level = np.clip(SOUND['intercept']-rms*SOUND['slope'],SOUND['duck_floor'],SOUND['duck_ceiling'])
        duck = np.interp(np.arange(len(spoken)),np.arange(len(rms))*window+window/2,level)
        for ch in (0,1):
            y = bed[block,ch]*duck + spoken
            bed[block,ch] = .88*np.tanh(y*1.32/.88)
    return bed


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('cues',type=Path)
    cli.add_argument('--seconds',type=float,default=PROFILE['default_seconds'])
    args = cli.parse_args()
    events = json.loads(args.cues.read_text(encoding='utf-8-sig'))
    names = verify(events,args.seconds)
    print(f"{len(events)} cues, {len(names)} effect types. Check the mix against the picture and narration.")
