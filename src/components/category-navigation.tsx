"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { gsap } from "gsap";
import { site, type Category } from "@/data/site";
import { CATEGORY_ORDER_KEY, moveCategory, parseCategoryOrder } from "@/lib/category-order";

const defaultOrder = site.categories.map((item) => item.id);
const label = (id: Category) => site.categories.find((item) => item.id === id)!.label;
type Drag = {
  id: Category; pointer: number; button: HTMLButtonElement; order: Category[];
  startX: number; startY: number; x: number; scroll: number; contentWidth: number; target: number;
  active: boolean; scrolling: boolean; pointerType: string; timer: number;
  gap: number; layout: Map<Category, { left: number; width: number }>;
  tick?: (time: number, delta: number) => void;
};

export function CategoryNavigation({ selected, completed, onSelect }: {
  selected: Category; completed: string[]; onSelect: (id: Category) => void;
}) {
  const [order, setOrder] = useState<Category[]>(defaultOrder);
  const [message, setMessage] = useState("");
  const rail = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const drag = useRef<Drag | null>(null);
  const suppressClick = useRef(false);
  const pendingFocus = useRef<string | null>(null);
  const previousRects = useRef(new Map<Element, DOMRect>());

  useEffect(() => {
    try { setOrder(parseCategoryOrder(localStorage.getItem(CATEGORY_ORDER_KEY), defaultOrder)); }
    catch { /* Storage can be blocked; reordering still works for this visit. */ }
  }, []);

  useLayoutEffect(() => {
    const target = pendingFocus.current ? document.getElementById(pendingFocus.current) : null;
    target?.scrollIntoView({ block: "nearest", inline: "nearest" });
    target?.focus({ preventScroll: true });
    pendingFocus.current = null;
    // React owns these keyed nodes; restore focus after its DOM move.
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
      previousRects.current.forEach((before, element) => {
        const after = element.getBoundingClientRect();
        gsap.fromTo(element, { x: before.left - after.left, y: before.top - after.top },
          { x: 0, y: 0, duration: 0.22, ease: "power2.out", clearProps: "transform", overwrite: true });
      });
    }
    previousRects.current.clear();
  }, [order]);

  function applyOrder(next: Category[], id: Category, focusId: string) {
    if (next.every((item, index) => item === order[index])) return false;
    document.querySelectorAll(".category-rail [role=tab], .category-order-list > li").forEach((element) => {
      gsap.killTweensOf(element);
      previousRects.current.set(element, element.getBoundingClientRect());
      gsap.set(element, { clearProps: "transform" });
    });
    pendingFocus.current = focusId;
    setOrder(next);
    try {
      localStorage.setItem(CATEGORY_ORDER_KEY, JSON.stringify(next));
      setMessage(`${label(id)} dipindahkan ke posisi ${next.indexOf(id) + 1} dari ${next.length}. Urutan tersimpan.`);
    } catch {
      setMessage("Urutan berubah, tetapi browser tidak mengizinkan penyimpanan. Urutan akan reset saat halaman dimuat ulang.");
    }
    return true;
  }

  function updateDrag() {
    const current = drag.current;
    const list = rail.current;
    if (!current?.active || !list) return;
    const desired = current.x - current.startX + list.scrollLeft - current.scroll;
    // Keep the lifted tab from enlarging its own scroll destination.
    const translate = Math.max(-current.button.offsetLeft + 6,
      Math.min(desired, current.contentWidth - current.button.offsetLeft - current.button.offsetWidth - 6));
    current.button.style.setProperty("--drag-x", `${translate}px`);
    const bounds = list.getBoundingClientRect();
    const x = Math.max(bounds.left, Math.min(bounds.right, current.x)) - bounds.left + list.scrollLeft;
    const others = [...list.querySelectorAll<HTMLButtonElement>("[role=tab]")].filter((button) => button !== current.button);
    const index = others.findIndex((button) => x < button.offsetLeft + button.offsetWidth / 2);
    const target = index < 0 ? others.length : index;
    if (target === current.target) return;
    current.target = target;
    let left = current.layout.get(current.order[0])!.left;
    for (const id of moveCategory(current.order, current.id, target)) {
      const layout = current.layout.get(id)!;
      if (id !== current.id) {
        gsap.to(document.getElementById(`category-${id}`), {
          x: left - layout.left,
          duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.22,
          ease: "power2.out", overwrite: true,
        });
      }
      left += layout.width + current.gap;
    }
  }

  function finishDrag(commit: boolean) {
    const current = drag.current;
    if (!current) return;
    window.clearTimeout(current.timer);
    if (current.tick) gsap.ticker.remove(current.tick);
    if (current.scrolling) suppressClick.current = true;
    const releasedLeft = current.button.getBoundingClientRect().left;
    let changed = false;
    if (current.active) {
      suppressClick.current = true;
      if (commit) changed = applyOrder(moveCategory(current.order, current.id, current.target), current.id, `category-${current.id}`);
      else setMessage("Pemindahan dibatalkan. Urutan tidak berubah.");
    }
    current.button.classList.remove("is-dragging");
    current.button.style.removeProperty("--drag-x");
    if (rail.current) delete rail.current.dataset.dragging;
    drag.current = null;
    if (current.button.hasPointerCapture(current.pointer)) current.button.releasePointerCapture(current.pointer);
    if (current.active && !changed) {
      const tabs = rail.current?.querySelectorAll("[role=tab]");
      const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
      tabs?.forEach((element) => {
        if (element !== current.button) gsap.to(element, { x: 0, duration: reduced ? 0 : 0.22, clearProps: "transform", overwrite: true });
      });
      gsap.fromTo(current.button, { x: releasedLeft - current.button.getBoundingClientRect().left },
        { x: 0, duration: reduced ? 0 : 0.22, ease: "power2.out", clearProps: "transform", overwrite: true });
    }
  }

  useEffect(() => {
    const cancel = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && drag.current) {
        event.preventDefault();
        finishDrag(false);
      }
    };
    document.addEventListener("keydown", cancel);
    const list = rail.current;
    const preventScrollWhileDragging = (event: TouchEvent) => {
      if (event.touches.length !== 1) { finishDrag(false); return; }
      if (drag.current?.active && event.cancelable) event.preventDefault();
    };
    list?.addEventListener("touchmove", preventScrollWhileDragging, { passive: false });
    return () => {
      document.removeEventListener("keydown", cancel);
      list?.removeEventListener("touchmove", preventScrollWhileDragging);
      finishDrag(false);
      rail.current?.querySelectorAll("[role=tab]").forEach((element) => gsap.killTweensOf(element));
    };
    // The active drag contains its own order snapshot and pointer state.
  }, []);

  function press(event: PointerEvent<HTMLButtonElement>, id: Category) {
    suppressClick.current = false;
    if (!event.isPrimary || event.button !== 0 || drag.current) return;
    const button = event.currentTarget;
    const current: Drag = {
      id, pointer: event.pointerId, button, order: [...order],
      startX: event.clientX, startY: event.clientY, x: event.clientX,
      scroll: rail.current!.scrollLeft, contentWidth: rail.current!.scrollWidth, target: order.indexOf(id), active: false,
      scrolling: false, pointerType: event.pointerType, timer: 0,
      gap: parseFloat(getComputedStyle(rail.current!).columnGap) || 0,
      layout: new Map(order.map((item) => {
        const element = document.getElementById(`category-${item}`)!;
        return [item, { left: element.offsetLeft, width: element.offsetWidth }];
      })),
    };
    drag.current = current;
    button.setPointerCapture(event.pointerId);
    current.timer = window.setTimeout(() => {
      if (drag.current !== current) return;
      current.active = true;
      current.button.classList.add("is-dragging");
      rail.current!.dataset.dragging = "true";
      setMessage(`${label(current.id)} sedang dipindahkan. Lepaskan untuk menyimpan, atau tekan Escape untuk membatalkan.`);
      current.tick = (_, delta) => {
        const list = rail.current;
        if (!list) return;
        const rect = list.getBoundingClientRect();
        const direction = current.x < rect.left + 38 ? (current.x - rect.left - 38) / 38
          : current.x > rect.right - 38 ? (current.x - rect.right + 38) / 38 : 0;
        list.scrollLeft += Math.max(-1, Math.min(1, direction)) * 280 * Math.min(delta, 32) / 1000;
        updateDrag();
      };
      gsap.ticker.add(current.tick);
      updateDrag();
    }, 280);
  }

  function move(event: PointerEvent<HTMLButtonElement>) {
    const current = drag.current;
    if (!current || event.pointerId !== current.pointer) return;
    current.x = event.clientX;
    const dx = Math.abs(event.clientX - current.startX);
    const dy = Math.abs(event.clientY - current.startY);
    if (!current.active && !current.scrolling && Math.max(dx, dy) > 8) {
      window.clearTimeout(current.timer);
      if (current.pointerType === "touch" || dy > dx) { finishDrag(false); return; }
      current.scrolling = true;
      rail.current!.dataset.dragging = "true";
    }
    if (current.scrolling) {
      rail.current!.scrollLeft = current.scroll + current.startX - event.clientX;
      event.preventDefault();
      return;
    }
    if (current.active) { event.preventDefault(); updateDrag(); }
  }

  function select(id: Category) {
    onSelect(id);
    document.getElementById(`category-${id}`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    if (drag.current?.active) return;
    const offset = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
      event.preventDefault();
      dialog.current?.showModal();
      return;
    }
    if (event.altKey && offset) {
      event.preventDefault();
      if (index + offset >= 0 && index + offset < order.length) {
        applyOrder(moveCategory(order, order[index], index + offset), order[index], `category-${order[index]}`);
      }
      return;
    }
    if (!offset && event.key !== "Home" && event.key !== "End") return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? order.length - 1 : (index + offset + order.length) % order.length;
    select(order[next]);
    document.getElementById(`category-${order[next]}`)?.focus({ preventScroll: true });
  }

  return <>
    <div className="category-wrap page-enter">
      <div className="category-rail" role="tablist" aria-label="Workspace categories" ref={rail}>
        {order.map((id, index) => <button type="button" role="tab" id={`category-${id}`}
          aria-selected={selected === id} tabIndex={selected === id ? 0 : -1} key={id}
          aria-describedby="category-instructions" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
          onClick={(event) => {
            if (drag.current?.active) { event.preventDefault(); return; }
            if (suppressClick.current) { suppressClick.current = false; event.preventDefault(); return; }
            select(id);
          }}
          onContextMenu={(event) => {
            event.preventDefault();
            if (drag.current?.active) return;
            finishDrag(false);
            dialog.current?.showModal();
          }}
          onKeyDown={(event) => navigate(event, index)} onPointerDown={(event) => press(event, id)}
          onPointerMove={move} onPointerUp={(event) => { if (event.pointerId === drag.current?.pointer) finishDrag(true); }}
          onPointerCancel={(event) => { if (event.pointerId === drag.current?.pointer) finishDrag(false); }}
          onLostPointerCapture={(event) => { if (event.pointerId === drag.current?.pointer) finishDrag(false); }}>
          {label(id)}<span className="category-count">{site.tasks[id].filter((task) => !completed.includes(task.id)).length}</span>
        </button>)}
      </div>
    </div>
    <p id="category-instructions" className="sr-only" lang="id">Geser untuk scroll. Tahan sebentar sampai kategori terangkat, lalu geser untuk mengubah urutan. Gunakan Alt dan panah kiri/kanan dengan keyboard, atau buka menu konteks untuk tombol pemindahan.</p>
    <dialog id="category-settings" className="sheet category-sheet" ref={dialog} aria-labelledby="category-sheet-title">
      <div className="sheet-handle" aria-hidden="true" />
      <div className="sheet-topbar"><span className="sheet-eyebrow">YOUR WORKSPACE</span>
        <button className="icon-button close-button" aria-label="Tutup pengaturan kategori" onClick={() => dialog.current?.close()} autoFocus><X size={20} aria-hidden="true" /></button>
      </div>
      <h1 id="category-sheet-title" lang="id">Atur kategori</h1>
      <p className="sheet-description" lang="id">Tahan kategori di Home sampai terangkat lalu geser, atau gunakan tombol di bawah.</p>
      <ol className="category-order-list" lang="id">
        {order.map((id, index) => <li key={id}>
          <span className="category-position">{index + 1}</span><span className="category-order-name" lang="en">{label(id)}</span>
          {([-1, 1] as const).map((direction) => {
            const blocked = index + direction < 0 || index + direction >= order.length;
            return <button key={direction} id={`move-${id}-${direction}`} className="category-move" aria-label={`Pindahkan ${label(id)} ke ${direction < 0 ? "kiri" : "kanan"}`}
              aria-disabled={blocked} onClick={() => {
                if (!blocked) applyOrder(moveCategory(order, id, index + direction), id, `move-${id}-${direction}`);
              }}>{direction < 0 ? "Kiri" : "Kanan"}</button>;
          })}
        </li>)}
      </ol>
      <p className="category-save-note" role="status" lang="id">{message || "Urutan tersimpan otomatis di browser ini."}</p>
      <button className="primary-button" lang="id" onClick={() => dialog.current?.close()}>Selesai</button>
    </dialog>
    <p className="sr-only" role="status" lang="id">{message}</p>
  </>;
}
