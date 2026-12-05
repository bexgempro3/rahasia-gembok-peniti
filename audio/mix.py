#!/usr/bin/env python3
"""
Hybrid CC0 + Python Physical-Modeling DSP Stereo Mix for 'Rahasia Gembok Dibobol Pakai Peniti'.
Reads audio/events.json + audio/narration.wav + optional CC0 clips in assets/sfx/ -> audio/mix.wav.
"""

import json
import os
import sys
import numpy as np

sys.path.insert(0, os.path.abspath("scripts"))
from dsp import (
    SR,
    add,
    bp,
    brown,
    bus,
    compress,
    duck,
    env_ar,
    env_exp,
    fade,
    hp,
    limit,
    load_wav,
    lp,
    make_rng,
    modal,
    noise,
    norm,
    pink,
    plucked,
    room,
    samples,
    saturate,
    save_wav,
    stereo_wide,
    sweep,
    swept_bp,
    time_axis,
)

NARR_OFFSET = 0.35


def load_optional_cc0(path, rng, pitch_lo=0.93, pitch_hi=1.08, max_dur=None):
    if not os.path.exists(path):
        return None
    try:
        sig = load_wav(path, mono=True, pitch=float(rng.uniform(pitch_lo, pitch_hi)))
        if max_dur is not None:
            sig = sig[: samples(max_dur)]
        sig = hp(sig, 85.0)
        sig = fade(sig, 0.004, 0.02)
        return norm(sig, 0.85)
    except Exception:
        return None


def synth_whoosh(dur, f_start, f_end, rng):
    n = samples(dur)
    t = time_axis(dur)
    f_curve = np.linspace(f_start, f_end, n)
    air = swept_bp(pink(dur, rng) * 0.8 + brown(dur, rng) * 0.4, f_curve, q=2.2)
    env = np.sin(np.pi * np.clip(t / max(dur, 1e-4), 0, 1)) ** 1.4
    return norm(fade(air * env, 0.015, 0.03), 0.72)


def synth_brass_tap(rng):
    dur = 0.28
    exc = hp(noise(dur, rng), 1200) * env_exp(dur, 0.0025)
    # Dense brass padlock body modal resonances
    body = modal(
        exc,
        [
            (460 * rng.uniform(0.97, 1.03), 0.065, 0.9),
            (1180 * rng.uniform(0.96, 1.04), 0.055, 1.0),
            (2480 * rng.uniform(0.96, 1.04), 0.045, 0.85),
            (4320 * rng.uniform(0.95, 1.05), 0.025, 0.55),
        ],
    )
    click = hp(noise(0.02, rng), 3200) * env_exp(0.02, 0.0018) * 0.75
    out = np.zeros(samples(dur))
    out += body
    out[: len(click)] += click
    cc0 = load_optional_cc0("assets/sfx/metal_click.wav", rng, 0.9, 1.08, max_dur=0.22)
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.45
    return norm(fade(out, 0.001, 0.03), 0.92)


def synth_laser_slice(rng):
    dur = 1.15
    t = time_axis(dur)
    # Crisp sci-fi technical scan beam + subtle high-freq shimmer
    f_curve = 320 + 680 * np.sin(np.pi * t / dur)
    tone = sweep(f_curve) * 0.35 + sweep(f_curve * 2.01) * 0.2
    air = swept_bp(pink(dur, rng), np.linspace(900, 3600, len(t)), q=3.5) * 0.55
    env = env_ar(dur, 0.08, 0.25)
    return norm(fade((tone + air) * env, 0.02, 0.06), 0.78)


def synth_shell_slide(rng):
    dur = 1.1
    t = time_axis(dur)
    # Smooth heavy brushed brass sliding off + subtle magnetic release thud
    f_curve = np.linspace(650, 2100, len(t))
    scrape = swept_bp(pink(dur, rng), f_curve, q=3.0) * env_ar(dur, 0.12, 0.30)
    thud = sweep(np.linspace(145, 58, samples(0.18))) * env_exp(0.18, 0.045)
    out = scrape * 0.65
    out[: len(thud)] += thud * 0.85
    cc0 = load_optional_cc0("assets/sfx/metal_scrape.wav", rng, 0.88, 1.05, max_dur=0.95)
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.50
    return norm(fade(out, 0.01, 0.08), 0.88)


def synth_spring_settle(rng):
    dur = 0.55
    out = np.zeros(samples(dur))
    for k in range(5):
        at = int(k * 0.075 * SR)
        twang = plucked(0.22, 620 + k * 95 + rng.uniform(-18, 18), decay=0.992, brightness=0.65, rng=rng)
        end = min(len(out), at + len(twang))
        out[at:end] += twang[: end - at] * 0.42
    return norm(fade(out, 0.005, 0.06), 0.62)


def synth_callout_pop(rng):
    dur = 0.16
    t = time_axis(dur)
    sig = sweep(np.linspace(540, 1180, len(t))) * env_exp(dur, 0.032)
    ping = np.sin(2 * np.pi * 1760 * t) * env_exp(dur, 0.022) * 0.35
    return norm(fade(sig + ping, 0.002, 0.02), 0.65)


def synth_line_reveal(rng):
    dur = 0.50
    t = time_axis(dur)
    f_curve = np.linspace(420, 1480, len(t))
    shimmer = (sweep(f_curve) * 0.4 + swept_bp(pink(dur, rng), f_curve * 1.8, q=4.0) * 0.6) * env_ar(dur, 0.04, 0.22)
    return norm(fade(shimmer, 0.008, 0.05), 0.72)


def synth_jam_clunk(rng):
    dur = 0.32
    exc = hp(noise(dur, rng), 700) * env_exp(dur, 0.004)
    # Heavy locked metal-on-metal clunk + short spring rattle
    clunk = modal(
        exc,
        [
            (220 * rng.uniform(0.95, 1.05), 0.055, 1.0),
            (590 * rng.uniform(0.95, 1.05), 0.045, 0.9),
            (1540 * rng.uniform(0.95, 1.05), 0.035, 0.8),
            (3150 * rng.uniform(0.95, 1.05), 0.018, 0.5),
        ],
    )
    sub = sweep(np.linspace(135, 48, samples(0.14))) * env_exp(0.14, 0.035) * 0.85
    out = np.zeros(samples(dur))
    out += clunk
    out[: len(sub)] += sub
    cc0 = load_optional_cc0("assets/sfx/padlock.wav", rng, 0.88, 1.05, max_dur=0.26)
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.55
    return norm(saturate(fade(out, 0.001, 0.03), 1.35), 0.96)


def synth_tool_insert(rng, bright=False):
    dur = 0.45
    t = time_axis(dur)
    f0 = 1600 if bright else 1100
    f1 = 3400 if bright else 2200
    scrape = swept_bp(pink(dur, rng), np.linspace(f0, f1, len(t)), q=3.2) * env_ar(dur, 0.06, 0.16)
    seat_exc = hp(noise(0.14, rng), 1800) * env_exp(0.14, 0.0025)
    seat = modal(seat_exc, [(1450, 0.035, 0.9), (3200, 0.025, 0.8)])
    out = scrape * 0.55
    at = samples(0.24)
    end = min(len(out), at + len(seat))
    out[at:end] += seat[: end - at] * 0.9
    cc0 = load_optional_cc0("assets/sfx/metal_scrape.wav", rng, 1.05 if bright else 0.92, 1.18 if bright else 1.04, max_dur=0.38)
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.40
    return norm(fade(out, 0.004, 0.04), 0.82)


def synth_torque_creak(rng):
    dur = 0.55
    t = time_axis(dur)
    # Tight metallic friction micro-creak
    grain = bp(noise(dur, rng), 1100, 3200) * (0.5 + 0.5 * np.sin(2 * np.pi * 24 * t))
    res = modal(grain * env_ar(dur, 0.08, 0.22), [(920, 0.03, 0.7), (2180, 0.025, 0.85)])
    return norm(fade(res, 0.01, 0.06), 0.72)


def synth_pin_bind(rng):
    dur = 0.24
    exc = hp(noise(dur, rng), 2000) * env_exp(dur, 0.002)
    sig = modal(exc, [(1680, 0.05, 0.85), (3420, 0.04, 1.0), (5200, 0.02, 0.45)])
    sub = sweep(np.linspace(190, 95, samples(0.08))) * env_exp(0.08, 0.02) * 0.45
    out = sig.copy()
    out[: len(sub)] += sub
    return norm(fade(out, 0.001, 0.03), 0.88)


def synth_pick_scrape(rng):
    dur = 0.22
    t = time_axis(dur)
    sig = swept_bp(pink(dur, rng), np.linspace(2200, 4200, len(t)), q=4.0) * env_ar(dur, 0.03, 0.09)
    return norm(fade(sig, 0.004, 0.02), 0.52)


def synth_pin_lift(dur, rng):
    d = float(np.clip(dur, 0.28, 2.2))
    t = time_axis(d)
    # Soft ascending coiled steel spring compression + delicate brass slide
    slide = swept_bp(pink(d, rng), np.linspace(1500, 3100, len(t)), q=3.8) * env_ar(d, 0.06, 0.12) * 0.45
    coil = plucked(min(d, 0.45), 950 + rng.uniform(-60, 80), decay=0.994, brightness=0.55, rng=rng) * 0.35
    out = slide
    out[: len(coil)] += coil
    cc0 = load_optional_cc0("assets/sfx/spring_metal.wav", rng, 1.05, 1.25, max_dur=min(d, 0.6))
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.30
    return norm(fade(out, 0.01, 0.04), 0.58)


def synth_pin_click(step, is_final, rng):
    dur = 0.38 if is_final else 0.24
    # Ascending musical lockpicking pitch ladder across the 5 pins!
    pitch_scale = [1.00, 1.12, 1.25, 1.40, 1.62][min(int(step), 4)]
    exc = hp(noise(dur, rng), 2400) * env_exp(dur, 0.0016)
    modes = [
        (1950 * pitch_scale, 0.042, 0.85),
        (3350 * pitch_scale, 0.038, 1.00),
        (5400 * pitch_scale, 0.022, 0.65),
    ]
    if is_final:
        # Extra crisp resonant brass-emerald release ping on the final 5th pin!
        modes.append((880 * 1.5, 0.14, 0.75))
        modes.append((1760 * 1.5, 0.11, 0.65))
    sig = modal(exc, modes)

    # Sharp tactile mechanical snap transient
    snap = hp(noise(0.015, rng), 3800) * env_exp(0.015, 0.0012) * 0.95
    out = sig.copy()
    out[: len(snap)] += snap

    if is_final:
        punch = sweep(np.linspace(160, 55, samples(0.12))) * env_exp(0.12, 0.03) * 0.65
        out[: len(punch)] += punch

    cc0 = load_optional_cc0("assets/sfx/metal_click.wav", rng, 0.95 * pitch_scale * 0.88, 1.05 * pitch_scale * 0.92, max_dur=0.20)
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.55

    return norm(saturate(fade(out, 0.0005, 0.04), 1.25), 0.98 if is_final else 0.92)


def synth_cylinder_turn(rng):
    dur = 1.15
    t = time_axis(dur)
    # Smooth precision brass core rotating 90 degrees with micro-bearing glide
    glide = swept_bp(pink(dur, rng), np.linspace(550, 1450, len(t)), q=3.0) * env_ar(dur, 0.12, 0.25)
    body = sweep(np.linspace(140, 220, len(t))) * env_ar(dur, 0.15, 0.30) * 0.28
    out = glide * 0.75 + body
    cc0 = load_optional_cc0("assets/sfx/metal_scrape.wav", rng, 0.78, 0.90, max_dur=0.95)
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.45
    return norm(fade(out, 0.015, 0.08), 0.85)


def synth_pawl_retract(rng):
    dur = 0.24
    exc = hp(noise(dur, rng), 1400) * env_exp(dur, 0.003)
    sig = modal(exc, [(780, 0.045, 0.9), (1920, 0.035, 1.0), (3650, 0.02, 0.6)])
    return norm(fade(sig, 0.001, 0.03), 0.88)


def synth_shackle_pop(rng):
    dur = 0.65
    # Massive satisfying steel spring launch + heavy hardened steel latch release!
    exc = hp(noise(dur, rng), 900) * env_exp(dur, 0.004)
    steel = modal(
        exc,
        [
            (380, 0.09, 0.85),
            (1260, 0.11, 1.00),
            (2680, 0.14, 0.95),
            (4850, 0.09, 0.65),
        ],
    )
    sub = sweep(np.linspace(180, 42, samples(0.22))) * env_exp(0.22, 0.055) * 1.15
    spring_zing = plucked(0.42, 740, decay=0.996, brightness=0.82, rng=rng) * 0.65
    out = np.zeros(samples(dur))
    out += steel
    out[: len(sub)] += sub
    out[: len(spring_zing)] += spring_zing
    cc0 = load_optional_cc0("assets/sfx/padlock.wav", rng, 0.96, 1.06, max_dur=0.55)
    if cc0 is not None:
        out[: len(cc0)] += cc0 * 0.75
    return norm(saturate(fade(out, 0.001, 0.08), 1.45), 1.0)


def synth_shackle_ring(rng):
    dur = 1.05
    exc = hp(noise(dur, rng), 2200) * env_exp(dur, 0.003)
    ring = modal(
        exc,
        [
            (1840, 0.28, 0.9),
            (3720, 0.22, 0.8),
            (5580, 0.14, 0.45),
        ],
    )
    return norm(fade(ring, 0.002, 0.15), 0.72)


def build_event_sound(e, rng):
    kind = e.get("type", "")
    if kind == "cam_whoosh":
        return synth_whoosh(0.55, 220, 780, rng)
    if kind == "tool_whoosh":
        return synth_whoosh(0.38, 380, 1450, rng)
    if kind == "brass_tap":
        return synth_brass_tap(rng)
    if kind == "laser_slice":
        return synth_laser_slice(rng)
    if kind == "shell_slide":
        return synth_shell_slide(rng)
    if kind == "spring_settle":
        return synth_spring_settle(rng)
    if kind == "callout_pop":
        return synth_callout_pop(rng)
    if kind == "line_reveal":
        return synth_line_reveal(rng)
    if kind == "jam_clunk":
        return synth_jam_clunk(rng)
    if kind == "wrench_insert":
        return synth_tool_insert(rng, bright=False)
    if kind == "torque_creak":
        return synth_torque_creak(rng)
    if kind == "pin_bind":
        return synth_pin_bind(rng)
    if kind == "pick_insert":
        return synth_tool_insert(rng, bright=True)
    if kind == "pick_scrape":
        return synth_pick_scrape(rng)
    if kind == "pin_lift":
        return synth_pin_lift(e.get("dur", 0.55), rng)
    if kind == "pin_click":
        return synth_pin_click(e.get("step", 0), False, rng)
    if kind == "final_click":
        return synth_pin_click(4, True, rng)
    if kind == "cylinder_turn":
        return synth_cylinder_turn(rng)
    if kind == "pawl_retract":
        return synth_pawl_retract(rng)
    if kind == "shackle_pop":
        return synth_shackle_pop(rng)
    if kind == "shackle_ring":
        return synth_shackle_ring(rng)
    return None


def build_living_ambience(dur, rng):
    """Modern Zack D. Films clean technical studio ambience + gentle pulse bed + pre-climax hush."""
    n = samples(dur)
    t = time_axis(dur)

    # 1. Subtle studio air + warm low harmonic bed (D2 = 73.42Hz + A2 = 110Hz)
    air = lp(pink(dur, rng), 1800) * 0.22 + lp(brown(dur, rng), 260) * 0.35
    drone = (
        np.sin(2 * np.pi * 73.42 * t) * 0.22
        + np.sin(2 * np.pi * 110.0 * t + 0.5) * 0.12
        + np.sin(2 * np.pi * 146.83 * t) * 0.06
    ) * (0.78 + 0.22 * np.sin(2 * np.pi * 0.22 * t))

    bed_mono = hp(air + drone, 38.0)

    # Blend CC0 real room tone loop if downloaded
    cc0_room = load_optional_cc0("assets/sfx/room_tone.wav", rng, 0.98, 1.02)
    if cc0_room is not None and len(cc0_room) > SR:
        tiled = np.resize(cc0_room, n)
        bed_mono = bed_mono + lp(tiled, 2400) * 0.18

    stereo_bed = stereo_wide(norm(bed_mono, 0.65), delay_ms=11.0)

    # 2. Delicate rhythmic technical precision micro-pulse (subtle 120 BPM studio tick)
    tick_exc = hp(noise(0.03, rng), 2400) * env_exp(0.03, 0.0025)
    tick_sig = modal(tick_exc, [(1650, 0.015, 0.6), (3200, 0.01, 0.4)]) * 0.16
    sec = 0.5
    idx = 0
    while sec < dur - 2.2:
        # Pause subtle pulse during dramatic silence beat (43.75 - 44.20s)
        if not (43.72 <= sec <= 44.22):
            g = 0.20 if (idx % 2 == 0) else 0.11
            add(stereo_bed, tick_sig, at_sec=sec, gain=g, pan=-0.22 if idx % 2 == 0 else 0.22)
        sec += 0.5
        idx += 1

    # 3. Deliberate pre-climax dramatic silence dip right before final Pin #4 clicks (43.78s - 44.18s)!
    hush = np.ones(n, dtype=np.float64)
    s0, s1, s2, s3 = samples(43.65), samples(43.82), samples(44.14), samples(44.24)
    if s3 < n:
        hush[s0:s1] = np.linspace(1.0, 0.08, s1 - s0)
        hush[s1:s2] = 0.08
        hush[s2:s3] = np.linspace(0.08, 1.0, s3 - s2)
    stereo_bed *= hush[:, None]

    return fade(stereo_bed, 0.35, 1.1)


def main():
    ev_data = json.load(open("audio/events.json", "r", encoding="utf-8"))
    DUR = float(ev_data["dur"])
    EV = ev_data["ev"]
    rng = make_rng(42)

    vo = bus(DUR)
    fx = bus(DUR)

    # 1. Narration voiceover stem
    narr = compress(load_wav("audio/narration.wav", mono=True), threshold=0.28, ratio=3.0)
    add(vo, narr, at_sec=NARR_OFFSET, gain=0.96, pan=0.0)

    # 2. Hybrid mechanical foley stem synced to window.EV
    matched = 0
    for e in EV:
        sig = build_event_sound(e, rng)
        if sig is not None:
            matched += 1
            add(
                fx,
                sig,
                at_sec=float(e["t"]),
                gain=float(e.get("v", 1.0)) * 0.58,
                pan=float(e.get("pan", rng.uniform(-0.28, 0.28))),
            )

    # Tight studio macro booth convolution reverb
    fx = room(fx, size=0.22, mix=0.14, damp=0.65)

    # 3. Living stereo ambience bed smoothly ducked under narration
    amb_bed = build_living_ambience(DUR, rng)
    amb = duck(amb_bed * 0.22, vo, amount=0.52, threshold=0.02, hold=0.20, smooth=0.16)

    mix = limit(vo + fx + amb, ceiling=0.94)
    save_wav("audio/mix.wav", mix, SR)

    db = lambda b: 20.0 * np.log10(np.sqrt(np.mean(b ** 2)) + 1e-9)
    print(f"events {matched}/{len(EV)} | vo {db(vo):.1f}dB | fx {db(fx):.1f}dB | amb {db(amb):.1f}dB")


if __name__ == "__main__":
    main()
