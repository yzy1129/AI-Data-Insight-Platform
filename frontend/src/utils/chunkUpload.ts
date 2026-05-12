const CHUNK_SIZE = 2 * 1024 * 1024; // 2MB

async function computeFileHash(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

function createChunks(file: File): Blob[] {
  const chunks: Blob[] = [];
  let start = 0;
  while (start < file.size) {
    const end = Math.min(start + CHUNK_SIZE, file.size);
    chunks.push(file.slice(start, end));
    start = end;
  }
  return chunks;
}

export interface ChunkUploadOptions {
  file: File;
  name?: string;
  description?: string;
  onProgress?: (percent: number) => void;
  concurrency?: number;
}

export interface ChunkUploadResult {
  success: boolean;
  data?: any;
  error?: string;
}

function getToken(): string {
  return localStorage.getItem('token') || '';
}

export async function chunkUpload(options: ChunkUploadOptions): Promise<ChunkUploadResult> {
  const { file, name, description, onProgress, concurrency = 3 } = options;

  const chunks = createChunks(file);
  const chunkCount = chunks.length;

  const fileHash = await computeFileHash(file);

  const initRes = await fetch('/api/upload/init', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      file_name: file.name,
      file_size: file.size,
      file_hash: fileHash,
      chunk_count: chunkCount,
      name,
      description,
    }),
  });

  if (!initRes.ok) {
    const err = await initRes.json().catch(() => ({ detail: '初始化失败' }));
    return { success: false, error: err.detail || '初始化失败' };
  }

  const { upload_id, uploaded_chunks } = await initRes.json();

  let uploaded = uploaded_chunks.length;
  onProgress?.(Math.round((uploaded / chunkCount) * 100));

  const pending: number[] = [];
  for (let i = 0; i < chunkCount; i++) {
    if (!uploaded_chunks.includes(i)) {
      pending.push(i);
    }
  }

  const uploadChunk = async (index: number): Promise<boolean> => {
    const formData = new FormData();
    formData.append('upload_id', upload_id);
    formData.append('chunk_index', String(index));
    formData.append('chunk', chunks[index], `${index}`);

    const res = await fetch('/api/upload/chunk', {
      method: 'POST',
      headers: { Authorization: `Bearer ${getToken()}` },
      body: formData,
    });

    if (!res.ok) return false;
    uploaded++;
    onProgress?.(Math.round((uploaded / chunkCount) * 100));
    return true;
  };

  const queue = [...pending];
  const workers: Promise<void>[] = [];

  for (let i = 0; i < Math.min(concurrency, queue.length); i++) {
    workers.push(
      (async () => {
        while (queue.length > 0) {
          const idx = queue.shift()!;
          const ok = await uploadChunk(idx);
          if (!ok) {
            throw new Error(`分片 ${idx} 上传失败`);
          }
        }
      })()
    );
  }

  try {
    await Promise.all(workers);
  } catch (err: any) {
    return { success: false, error: err.message || '分片上传失败' };
  }

  const mergeRes = await fetch('/api/upload/merge', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
    body: JSON.stringify({
      upload_id,
      file_name: file.name,
      file_hash: fileHash,
      name,
      description,
    }),
  });

  if (!mergeRes.ok) {
    const err = await mergeRes.json().catch(() => ({ detail: '合并失败' }));
    return { success: false, error: err.detail || '合并失败' };
  }

  const data = await mergeRes.json();
  return { success: true, data };
}
