import type { File as RemoteFile, Upload } from "./layer-3.js";
import type { ValtyClient } from "./client.js";

export interface TransferOptions {
  onProgress?: (fraction: number) => void;
  signal?: AbortSignal;
}
export interface UploadOptions extends TransferOptions {
  resume?: Uint8Array;
  onUpload?: (upload: Upload) => void;
}

export function transfers(client: ValtyClient) {
  return {
    async upload(source: Blob, options: UploadOptions = {}): Promise<RemoteFile> {
      const api = client.storage;
      options.signal?.throwIfAborted();
      const cfg = await api.getConfig();
      if (!source.size || (!options.resume && BigInt(source.size) > cfg.max_file_size))
        throw new RangeError("Invalid upload size");
      const upload = options.resume
        ? await api.getUpload({ upload_handle: options.resume })
        : await api.createUpload({ size: BigInt(source.size) });
      const { upload_handle, part_size } = upload;
      const done = new Set(upload.uploaded_parts);
      options.onUpload?.(upload);
      let next = 0;
      let sent = 0;
      const count = Math.ceil(source.size / part_size);
      for (const part of done)
        sent += Math.min(part_size, source.size - part * part_size);
      let failed = false;
      async function worker() {
        try {
          while (!failed && next < count) {
            options.signal?.throwIfAborted();
            const part = next++;
            if (done.has(part)) continue;
            const start = part * part_size;
            const data = new Uint8Array(await source.slice(start, start + part_size).arrayBuffer());
            await api.uploadPart({ upload_handle, part, data });
            sent += data.length;
            options.onProgress?.(sent / source.size);
          }
        } catch (error) {
          failed = true;
          throw error;
        }
      }
      const jobs = await Promise.allSettled(Array.from({ length: Math.min(count, cfg.max_parallel_parts) }, worker));
      for (const job of jobs) if (job.status === "rejected") throw job.reason;
      options.signal?.throwIfAborted();
      return api.completeUpload({ upload_handle });
    },
    async download(file: RemoteFile, options: TransferOptions = {}): Promise<Blob> {
      const { file_id, access_handle, size } = file;
      const { max_download_size: limit } = await client.storage.getConfig();
      const parts: BlobPart[] = [];
      let offset = 0n;
      while (offset < size) {
        options.signal?.throwIfAborted();
        const { data } = await client.storage.getFile({ file_id, access_handle, offset, limit });
        if (!data.length) throw new Error("Unexpected end of file");
        parts.push(data.slice());
        offset += BigInt(data.length);
        options.onProgress?.(Number(offset) / Number(size));
      }
      return new Blob(parts);
    },
  };
}
