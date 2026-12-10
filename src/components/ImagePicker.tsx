"use client";
import { useRef, useState } from "react";
import { Spinner } from "./Spinner";

/** Resizes photos in the browser (max 1400px, JPEG) so uploads stay small on Vercel. */
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.82));
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

export function ImagePicker({ existing = [] }: { existing?: string[] }) {
  const [keep, setKeep] = useState(existing);
  const [added, setAdded] = useState<{ file: File; url: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  function sync(next: { file: File }[]) {
    const dt = new DataTransfer();
    next.forEach((n) => dt.items.add(n.file));
    if (input.current) input.current.files = dt.files;
  }

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (!picked.length) return;
    setBusy(true);
    const shrunk = await Promise.all(picked.map(shrink));
    const next = [...added, ...shrunk.map((file) => ({ file, url: URL.createObjectURL(file) }))];
    setAdded(next);
    sync(next);
    setBusy(false);
  }

  function removeNew(i: number) {
    const next = added.filter((_, j) => j !== i);
    setAdded(next);
    sync(next);
  }

  return (
    <div>
      {keep.map((id) => <input key={id} type="hidden" name="keepImages" value={id} />)}
      <div className="flex flex-wrap gap-3">
        {keep.map((id) => (
          <figure key={id} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/images/${id}`} alt="" className="size-24 rounded-md border border-rule object-cover" />
            <button type="button" onClick={() => setKeep(keep.filter((k) => k !== id))}
              className="absolute -right-2 -top-2 rounded-full bg-brand px-2 text-xs font-bold text-white" aria-label="Remove image">×</button>
          </figure>
        ))}
        {added.map((a, i) => (
          <figure key={a.url} className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.url} alt="" className="size-24 rounded-md border-2 border-thread object-cover" />
            <button type="button" onClick={() => removeNew(i)}
              className="absolute -right-2 -top-2 rounded-full bg-brand px-2 text-xs font-bold text-white" aria-label="Remove image">×</button>
          </figure>
        ))}
        <label className="flex size-24 cursor-pointer items-center justify-center rounded-md border-2 border-dashed border-rule text-center text-sm text-ink-soft hover:border-ink">
          {busy ? <span className="flex flex-col items-center gap-1"><Spinner />Resizing…</span> : "Add photos"}
          <input type="file" accept="image/*" multiple className="sr-only" onChange={onPick} />
        </label>
      </div>
      {/* The resized files are submitted through this input */}
      <input ref={input} type="file" name="images" multiple className="hidden" tabIndex={-1} aria-hidden />
    </div>
  );
}
