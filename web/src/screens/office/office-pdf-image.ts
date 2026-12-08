import { getDocument, GlobalWorkerOptions, ImageKind, OPS, type PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { ProductImage } from '../../studio/product-input';

GlobalWorkerOptions.workerSrc = workerUrl;

interface EmbeddedImage {
  width: number;
  height: number;
  bitmap?: ImageBitmap;
  kind?: number;
  data?: Uint8Array | Uint8ClampedArray;
}

function imageObject(page: PDFPageProxy, id: string) {
  const objects = id.startsWith('g_') ? page.commonObjs : page.objs;
  return new Promise<EmbeddedImage | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), 3000);
    objects.get(id, (image: EmbeddedImage | null) => { clearTimeout(timer); resolve(image); });
  });
}

function imagePng(image: EmbeddedImage) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  if (image.bitmap) ctx.drawImage(image.bitmap, 0, 0);
  else if (image.data && image.kind === ImageKind.RGBA_32BPP) {
    ctx.putImageData(new ImageData(new Uint8ClampedArray(image.data), image.width, image.height), 0, 0);
  } else if (image.data && image.kind === ImageKind.RGB_24BPP) {
    const rgba = ctx.createImageData(image.width, image.height);
    for (let src = 0, dest = 0; src < image.data.length; src += 3, dest += 4) {
      rgba.data[dest] = image.data[src]!;
      rgba.data[dest + 1] = image.data[src + 1]!;
      rgba.data[dest + 2] = image.data[src + 2]!;
      rgba.data[dest + 3] = 255;
    }
    ctx.putImageData(rgba, 0, 0);
  } else return null;
  return canvas.toDataURL('image/png');
}

// PDF 앞쪽 페이지를 그림으로 (AI 카드가 이 제품만의 색·배경·소품을 따라가게 하는 참고용. 카드 글자·원문 근거로 쓰지 않음)
export async function pdfPagePictures(file: File, max = 3): Promise<string[]> {
  const loading = getDocument({ data: await file.arrayBuffer(), maxImageSize: 4_000_000, stopAtErrors: true });
  try {
    const pdf = await loading.promise;
    const pages: string[] = [];
    for (let n = 1; n <= Math.min(pdf.numPages, max); n++) {
      const page = await pdf.getPage(n);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: Math.min(2, 1200 / Math.max(base.width, base.height)) });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      const jpg = canvas.toDataURL('image/jpeg', 0.85).split(',')[1];
      if (jpg && jpg.length < 5_000_000) pages.push(jpg);
    }
    return pages;
  } catch {
    return [];
  } finally {
    await loading.destroy();
  }
}

export async function embeddedProductPhoto(files: File[]): Promise<ProductImage | null> {
  if (files.length !== 1) return null;
  const loading = getDocument({ data: await files[0]!.arrayBuffer(), maxImageSize: 4_000_000, disableFontFace: true, stopAtErrors: true });
  try {
    const pdf = await loading.promise;
    if (pdf.numPages > 12) return null;
    const seen = new Set<string>();
    let photo: EmbeddedImage | undefined;
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const ops = await page.getOperatorList({ annotationMode: 0 });
      for (let i = 0; i < ops.fnArray.length; i++) {
        const op = ops.fnArray[i];
        const args = ops.argsArray[i];
        if (op === OPS.paintImageXObject || op === OPS.paintImageXObjectRepeat) {
          const id = args[0] as string;
          if (seen.has(id)) continue;
          seen.add(id);
        } else if (op !== OPS.paintInlineImageXObject) continue;
        const image = op === OPS.paintInlineImageXObject ? args[0] as EmbeddedImage : await imageObject(page, args[0] as string);
        if (!image || image.width < 180 || image.height < 180) continue;
        const pageSize = page.getViewport({ scale: 1 });
        const shapeMatchesPage = Math.abs(image.width / image.height - pageSize.width / pageSize.height) < .055;
        if (shapeMatchesPage) return null;
        if (photo) return null;
        photo = image;
      }
    }
    const preview = photo ? imagePng(photo) : null;
    if (!preview || preview.length > 13_300_000) return null;
    return { file: 'pdf-product.png', desc: 'PDF에 포함된 제품 사진', source: files[0]!.name, usage: '가능', kind: '제품', data: preview.split(',')[1], preview };
  } catch {
    return null;
  } finally {
    await loading.destroy();
  }
}
