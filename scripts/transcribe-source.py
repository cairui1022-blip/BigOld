#!/usr/bin/env python3
"""Transcribe a short uploaded video using the locally cached faster-whisper model."""

import io
import json
import sys

try:
    import av
    import numpy as np
    from faster_whisper import WhisperModel
except ImportError:
    print(json.dumps({"status": "unavailable"}))
    sys.exit(0)

SAMPLE_RATE = 16_000
MAX_SECONDS = 180


def decode_audio(data):
    with av.open(io.BytesIO(data), mode="r") as container:
        if not container.streams.audio:
            return "no-audio", None
        if container.duration and container.duration > MAX_SECONDS * av.time_base:
            return "too-long", None
        resampler = av.AudioResampler(format="s16", layout="mono", rate=SAMPLE_RATE)
        frames = []
        size = 0
        for frame in container.decode(audio=0):
            for part in resampler.resample(frame):
                size += part.samples
                if size > MAX_SECONDS * SAMPLE_RATE:
                    return "too-long", None
                frames.append(part.to_ndarray().ravel())
        if not frames:
            return "no-audio", None
        frames.extend(part.to_ndarray().ravel() for part in resampler.resample(None))
        return "ok", np.concatenate(frames).astype(np.float32) / 32768.0


def transcribe():
    try:
        model = WhisperModel("base", device="cpu", compute_type="int8", cpu_threads=4, local_files_only=True)
    except (OSError, RuntimeError, ValueError):
        return {"status": "unavailable"}

    try:
        status, audio = decode_audio(sys.stdin.buffer.read())
    except (av.error.FFmpegError, ValueError):
        return {"status": "invalid"}
    if status != "ok":
        return {"status": status}

    segments, _ = model.transcribe(audio, beam_size=3, vad_filter=True, condition_on_previous_text=False)
    lines = []
    for segment in segments:
        seconds = int(segment.start)
        clock = f"{seconds // 3600:02d}:{seconds // 60 % 60:02d}:{seconds % 60:02d}"
        if segment.text.strip():
            lines.append(f"[{clock}] 未确认说话人: {segment.text.strip()}")
    return {"status": "ok", "rawText": "\n".join(lines)}


if __name__ == "__main__":
    print(json.dumps(transcribe(), ensure_ascii=False))
