import shutil
import subprocess
import sys
import wave


def find_ffmpeg() -> str | None:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    try:
        import imageio_ffmpeg  # type: ignore

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def main():
    if len(sys.argv) < 3:
        print("Usage: pcm-to-mp3.py <in.pcm> <out.mp3> [sample_rate]")
        sys.exit(1)

    in_pcm = sys.argv[1]
    out_mp3 = sys.argv[2]
    sample_rate = int(sys.argv[3]) if len(sys.argv) > 3 else 24000

    ffmpeg = find_ffmpeg()
    if ffmpeg:
        cmd = [
            ffmpeg,
            "-y",
            "-loglevel",
            "error",
            "-f",
            "s16le",
            "-ar",
            str(sample_rate),
            "-ac",
            "1",
            "-i",
            in_pcm,
            "-c:a",
            "libmp3lame",
            "-b:a",
            "64k",
            out_mp3,
        ]
        subprocess.run(cmd, check=True)
        return

    try:
        import av  # type: ignore
        import numpy as np  # type: ignore

        raw = open(in_pcm, "rb").read()
        if len(raw) % 2 == 1:
            raw = raw[:-1]
        samples = np.frombuffer(raw, dtype="<i2")

        container = av.open(out_mp3, mode="w", format="mp3")
        stream = container.add_stream("libmp3lame", rate=sample_rate)
        stream.layout = "mono"
        stream.bit_rate = 64000

        chunk = 4096
        pts = 0
        for start in range(0, len(samples), chunk):
            seg = samples[start : start + chunk]
            if len(seg) == 0:
                continue
            frame = av.AudioFrame.from_ndarray(
                seg.reshape(1, -1), format="s16", layout="mono"
            )
            frame.sample_rate = sample_rate
            frame.pts = pts
            pts += len(seg)
            for packet in stream.encode(frame):
                container.mux(packet)

        for packet in stream.encode(None):
            container.mux(packet)
        container.close()
        return
    except ImportError:
        pass

    # Fallback: emit WAV if neither ffmpeg nor PyAV is installed
    wav_out = out_mp3.rsplit(".", 1)[0] + ".wav"
    raw = open(in_pcm, "rb").read()
    if len(raw) % 2 == 1:
        raw = raw[:-1]
    with wave.open(wav_out, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        wf.writeframes(raw)
    print(f"Warning: MP3 encoder unavailable; wrote WAV fallback at {wav_out}", file=sys.stderr)
    sys.exit(2)


if __name__ == "__main__":
    main()
