using System.Buffers.Binary;
using System.Text;

namespace EnglishLearning.BLL.Services;

internal static class SpeakingAudioValidator
{
    private const int MinimumDurationSeconds = 2;
    // 5 phút, cộng vài giây do trình duyệt dừng ghi âm trễ.
    private const int MaximumDurationSeconds = 305;
    private const double MinimumRms = 0.004;

    public static void Validate(byte[] audio)
    {
        if (audio.Length < 44 ||
            !HasFourCc(audio, 0, "RIFF") ||
            !HasFourCc(audio, 8, "WAVE") ||
            BinaryPrimitives.ReadUInt32LittleEndian(audio.AsSpan(4, 4)) !=
                audio.Length - 8)
        {
            throw new ArgumentException("File WAV không hợp lệ.");
        }

        var format = 0;
        var channels = 0;
        var sampleRate = 0;
        var byteRate = 0;
        var blockAlign = 0;
        var bitsPerSample = 0;
        var dataOffset = -1;
        var dataLength = 0;
        var offset = 12;

        while (offset <= audio.Length - 8)
        {
            var chunkLength = BinaryPrimitives.ReadUInt32LittleEndian(
                audio.AsSpan(offset + 4, 4));
            var chunkOffset = offset + 8;
            if (chunkLength > audio.Length - chunkOffset)
                throw new ArgumentException("File WAV không hợp lệ.");

            if (HasFourCc(audio, offset, "fmt ") && chunkLength >= 16)
            {
                var chunk = audio.AsSpan(chunkOffset, (int)chunkLength);
                format = BinaryPrimitives.ReadUInt16LittleEndian(chunk);
                channels = BinaryPrimitives.ReadUInt16LittleEndian(chunk[2..]);
                sampleRate = (int)BinaryPrimitives.ReadUInt32LittleEndian(
                    chunk[4..]);
                byteRate = (int)BinaryPrimitives.ReadUInt32LittleEndian(
                    chunk[8..]);
                blockAlign = BinaryPrimitives.ReadUInt16LittleEndian(chunk[12..]);
                bitsPerSample = BinaryPrimitives.ReadUInt16LittleEndian(
                    chunk[14..]);
            }
            else if (HasFourCc(audio, offset, "data"))
            {
                dataOffset = chunkOffset;
                dataLength = (int)chunkLength;
            }

            offset = chunkOffset + (int)chunkLength + (int)(chunkLength & 1);
        }

        if (format != 1 ||
            channels != 1 ||
            sampleRate != 16000 ||
            byteRate != sampleRate * blockAlign ||
            blockAlign != 2 ||
            bitsPerSample != 16 ||
            dataOffset < 0 ||
            dataLength < blockAlign ||
            dataLength % blockAlign != 0)
        {
            throw new ArgumentException(
                "Âm thanh phải là WAV PCM 16 kHz, mono, 16-bit.");
        }

        var durationSeconds = dataLength / (double)(sampleRate * blockAlign);
        if (durationSeconds < MinimumDurationSeconds ||
            durationSeconds > MaximumDurationSeconds)
        {
            throw new ArgumentException(
                "Bản ghi phải dài từ 2 giây đến 5 phút.");
        }

        double sumSquares = 0;
        var sampleCount = dataLength / sizeof(short);
        for (var index = 0; index < dataLength; index += sizeof(short))
        {
            var sample = BinaryPrimitives.ReadInt16LittleEndian(
                audio.AsSpan(dataOffset + index, sizeof(short)));
            var normalizedSample = sample / 32768d;
            sumSquares += normalizedSample * normalizedSample;
        }

        if (Math.Sqrt(sumSquares / sampleCount) < MinimumRms)
        {
            throw new ArgumentException(
                "Bản ghi quá nhỏ hoặc gần như im lặng. Hãy kiểm tra microphone và ghi lại.");
        }
    }

    private static bool HasFourCc(byte[] audio, int offset, string value)
    {
        return audio.AsSpan(offset, 4).SequenceEqual(
            Encoding.ASCII.GetBytes(value));
    }
}
