"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import Cover from "@/app/components/Cover";
import EmptyState from "@/app/components/EmptyState";
import Icon from "@/app/components/Icon";
import KindTag from "@/app/components/KindTag";
import LoadError from "@/app/components/LoadError";
import MediaSearchBox from "@/app/components/MediaSearchBox";
import Sheet from "@/app/components/Sheet";
import { useRequireAuth } from "@/hooks/useAuth";
import { apiFetch } from "@/lib/api";
import { KINDS, KIND_PLURAL, plural } from "@/lib/media";
import type { MediaKind, MediaList, MediaListItem, SearchItem } from "@/types";

export default function ListsPage() {
  const { loading: authLoading } = useRequireAuth();
  const [lists, setLists] = useState<MediaList[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "failed" | "ready">("loading");
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [privateList, setPrivateList] = useState(true);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editing, setEditing] = useState(false);
  const [creating, setCreating] = useState(false);
  const [kind, setKind] = useState<MediaKind | "ALL">("ALL");
  const [busy, setBusy] = useState(false);
  const [itemBusy, setItemBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    setLoadState("loading");
    apiFetch<MediaList[]>("/api/lists")
      .then((data) => {
        setLists(data);
        setSelectedId(data[0]?.id ?? null);
        setLoadState("ready");
      })
      .catch(() => setLoadState("failed"));
  }, [authLoading, attempt]);

  const selected = useMemo(() => lists.find((list) => list.id === selectedId) ?? null, [lists, selectedId]);

  function selectList(id: string | null) {
    if (id === selectedId) return;
    setSelectedId(id);
    setEditing(false);
  }

  function startEditing() {
    if (!selected) return;
    setEditName(selected.name);
    setEditDescription(selected.description ?? "");
    setError(null);
    setEditing(true);
  }

  function replaceList(updated: MediaList) {
    setLists((current) => current.map((list) => list.id === updated.id ? updated : list));
  }

  async function createList(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const created = await apiFetch<MediaList>("/api/lists", {
        method: "POST",
        body: JSON.stringify({ name, description: description || null, privateList }),
      });
      setLists((current) => [created, ...current]);
      selectList(created.id);
      setName("");
      setDescription("");
      setPrivateList(true);
      setCreating(false);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not create list");
    } finally {
      setBusy(false);
    }
  }

  async function saveListDetails(event: React.FormEvent) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await apiFetch<MediaList>(`/api/lists/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({ name: editName, description: editDescription }),
      });
      replaceList(updated);
      setEditing(false);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not save this list");
    } finally {
      setBusy(false);
    }
  }

  async function addItem(item: SearchItem) {
    if (!selected) return;
    setError(null);
    try {
      const updated = await apiFetch<MediaList>(`/api/lists/${selected.id}/items`, {
        method: "POST",
        body: JSON.stringify(item),
      });
      replaceList(updated);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not add this item");
    }
  }

  async function removeItem(itemId: string) {
    if (!selected) return;
    setItemBusy(itemId);
    setError(null);
    try {
      await apiFetch<void>(`/api/lists/${selected.id}/items/${itemId}`, { method: "DELETE" });
      setLists((current) => current.map((list) => list.id === selected.id
        ? { ...list, items: list.items.filter((item) => item.id !== itemId).map((item, index) => ({ ...item, position: index })) }
        : list));
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not remove this item");
    } finally {
      setItemBusy(null);
    }
  }

  async function saveNote(itemId: string, note: string) {
    if (!selected) return false;
    setItemBusy(itemId);
    setError(null);
    try {
      const updated = await apiFetch<MediaList>(`/api/lists/${selected.id}/items/${itemId}`, {
        method: "PATCH",
        body: JSON.stringify({ note }),
      });
      replaceList(updated);
      return true;
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not save this note");
      return false;
    } finally {
      setItemBusy(null);
    }
  }

  async function moveItem(index: number, direction: -1 | 1) {
    if (!selected) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= selected.items.length) return;
    const reordered = [...selected.items];
    [reordered[index], reordered[nextIndex]] = [reordered[nextIndex], reordered[index]];
    setItemBusy(reordered[nextIndex].id);
    setError(null);
    try {
      const updated = await apiFetch<MediaList>(`/api/lists/${selected.id}/items/order`, {
        method: "PUT",
        body: JSON.stringify({ itemIds: reordered.map((item) => item.id) }),
      });
      replaceList(updated);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not reorder this list");
    } finally {
      setItemBusy(null);
    }
  }

  async function togglePrivacy() {
    if (!selected) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await apiFetch<MediaList>(`/api/lists/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({ privateList: !selected.privateList }),
      });
      replaceList(updated);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not update this list");
    } finally {
      setBusy(false);
    }
  }

  async function deleteList() {
    if (!selected || !window.confirm(`Delete ${selected.name}? This removes the list, not the media in your library.`)) return;
    setBusy(true);
    setError(null);
    try {
      await apiFetch<void>(`/api/lists/${selected.id}`, { method: "DELETE" });
      const remaining = lists.filter((list) => list.id !== selected.id);
      setLists(remaining);
      selectList(remaining[0]?.id ?? null);
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : "Could not delete this list");
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) return null;

  const sheetOpen = creating || editing;
  const startCreating = () => { setError(null); setCreating(true); };

  return (
    <>
      <div className="mb-5 flex min-h-11 items-center justify-between gap-4">
        <h1 className="heading">Lists</h1>
        {loadState === "ready" && lists.length > 0 && <button type="button" className="btn" onClick={startCreating}>New list</button>}
      </div>

      {error && !sheetOpen && <p className="error-note mb-4" role="alert">{error}</p>}
      {loadState === "failed" ? (
        <LoadError message="We couldn’t load your lists." onRetry={() => setAttempt((n) => n + 1)} />
      ) : loadState === "loading" ? (
        <>
          <p role="status" className="sr-only">Loading lists…</p>
          <div className="grid gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]" aria-hidden="true"><div className="skeleton h-24 lg:h-64" /><div className="skeleton h-96" /></div>
        </>
      ) : lists.length === 0 ? (
        <EmptyState title="No lists yet" description="Keep related titles together: a weekend watchlist, a reading order, or games to play next." action={<button type="button" className="btn" onClick={startCreating}>Create your first list</button>} />
      ) : (
        <div className="grid items-start gap-8 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-12">
          <nav className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:overflow-visible lg:p-0" aria-label="Your lists">
            {lists.map((list) => (
              <button key={list.id} type="button" aria-current={selectedId === list.id ? "true" : undefined} onClick={() => selectList(list.id)} className={`flex w-64 flex-none items-center gap-3 rounded-[10px] p-2.5 text-left lg:w-full ${selectedId === list.id ? "bg-ink text-white" : "bg-surface hover:bg-sunken"}`}>
                <span aria-hidden="true" className="grid h-14 w-[4.5rem] flex-none grid-cols-2 overflow-hidden rounded-md bg-sunken">
                  {list.items.slice(0, 2).map((item) => <span key={item.id} className="relative"><Cover src={item.posterUrl} kind={item.kind} sizes="36px" /></span>)}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-bold">{list.name}</span>
                  <span className={`text-[0.9375rem] ${selectedId === list.id ? "text-white/85" : "text-ink-2"}`}>{plural(list.items.length, "item", "items")} · {list.privateList ? "Private" : "Shared"}</span>
                </span>
              </button>
            ))}
          </nav>

          {selected && (
            <section className="min-w-0">
              <h2 className="break-words text-3xl sm:text-4xl">{selected.name}</h2>
              {selected.description && <p className="mt-2 max-w-[65ch] text-lg text-ink-2">{selected.description}</p>}
              <div className="-ml-3 mt-2 flex flex-wrap">
                <button type="button" className="btn-quiet" onClick={startEditing}>Edit</button>
                <button type="button" className="btn-quiet" onClick={togglePrivacy} disabled={busy}>Make {selected.privateList ? "shared" : "private"}</button>
                <button type="button" className="btn-danger" onClick={deleteList} disabled={busy}>Delete</button>
              </div>

              <div className="mb-6 mt-4 grid grid-cols-[8.5rem_minmax(0,1fr)] items-start gap-2">
                <select className="input" value={kind} onChange={(event) => setKind(event.target.value as MediaKind | "ALL")} aria-label="Media type to search">
                  <option value="ALL">All types</option>
                  {KINDS.map((value) => <option key={value} value={value}>{KIND_PLURAL[value]}</option>)}
                </select>
                <MediaSearchBox key={selected.id} kind={kind} onPick={addItem} placeholder="Search to add a title" />
              </div>

              {selected.items.length === 0 ? <EmptyState title="This list is empty" description="Search above to add its first movie, show, game or book." /> : (
                <ol className="space-y-3">
                  {selected.items.map((item, index) => (
                    <ListItemRow key={item.id} item={item} index={index} count={selected.items.length} busy={itemBusy === item.id} onMove={moveItem} onSaveNote={saveNote} onRemove={removeItem} />
                  ))}
                </ol>
              )}
            </section>
          )}
        </div>
      )}

      {creating && (
        <Sheet title="New list" onClose={() => setCreating(false)}>
          <form className="space-y-5" onSubmit={createList}>
            <ListFields name={name} setName={setName} description={description} setDescription={setDescription} />
            <label className="check"><input type="checkbox" checked={privateList} onChange={(event) => setPrivateList(event.target.checked)} />Keep this list private</label>
            {error && <p className="error-note" role="alert">{error}</p>}
            <button className="btn w-full" disabled={busy}>{busy ? "Creating…" : "Create list"}</button>
          </form>
        </Sheet>
      )}

      {editing && selected && (
        <Sheet title="Edit list" onClose={() => setEditing(false)}>
          <form className="space-y-5" onSubmit={saveListDetails}>
            <ListFields name={editName} setName={setEditName} description={editDescription} setDescription={setEditDescription} />
            {error && <p className="error-note" role="alert">{error}</p>}
            <button className="btn w-full" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          </form>
        </Sheet>
      )}
    </>
  );
}

function ListFields({ name, setName, description, setDescription }: { name: string; setName: (value: string) => void; description: string; setDescription: (value: string) => void }) {
  return (
    <>
      <label className="field">Name<input className="input mt-1.5 font-normal" required maxLength={80} value={name} onChange={(event) => setName(event.target.value)} /></label>
      <label className="field">Description<textarea className="input mt-1.5 min-h-24 font-normal" maxLength={500} value={description} onChange={(event) => setDescription(event.target.value)} /></label>
    </>
  );
}

function ListItemRow({ item, index, count, busy, onMove, onSaveNote, onRemove }: {
  item: MediaListItem;
  index: number;
  count: number;
  busy: boolean;
  onMove: (index: number, direction: -1 | 1) => Promise<void>;
  onSaveNote: (itemId: string, note: string) => Promise<boolean>;
  onRemove: (itemId: string) => Promise<void>;
}) {
  // Null while the note is only being read.
  const [draft, setDraft] = useState<string | null>(null);

  async function submitNote(event: React.FormEvent) {
    event.preventDefault();
    if (draft !== null && await onSaveNote(item.id, draft)) setDraft(null);
  }

  return (
    <li className="panel flex gap-4 p-3">
      <Link href={`/media/${item.mediaId}`} tabIndex={-1} aria-hidden="true" className="relative h-36 w-24 flex-none overflow-hidden rounded-md">
        <Cover src={item.posterUrl} kind={item.kind} sizes="96px" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 pt-1">
            <h3 className="mb-1.5 break-words text-lg leading-tight sm:text-xl"><Link href={`/media/${item.mediaId}`} className="hover:underline">{item.title}</Link></h3>
            <KindTag kind={item.kind} year={item.year} />
          </div>
          <div className="flex flex-none">
            <button className="icon-btn disabled:opacity-30" type="button" disabled={busy || index === 0} onClick={() => void onMove(index, -1)} aria-label={`Move ${item.title} up`}><Icon name="up" size={20} /></button>
            <button className="icon-btn disabled:opacity-30" type="button" disabled={busy || index === count - 1} onClick={() => void onMove(index, 1)} aria-label={`Move ${item.title} down`}><Icon name="down" size={20} /></button>
          </div>
        </div>

        {draft === null ? (
          <>
            {item.note && <p className="mt-2 max-w-[65ch]">{item.note}</p>}
            <div className="-mb-1 -ml-3 mt-auto flex flex-wrap pt-1">
              <button className="btn-quiet" type="button" onClick={() => setDraft(item.note ?? "")} aria-label={`${item.note ? "Edit" : "Add"} note for ${item.title}`}>{item.note ? "Edit note" : "Add note"}</button>
              <button className="btn-danger" type="button" disabled={busy} onClick={() => void onRemove(item.id)} aria-label={`Remove ${item.title}`}>Remove</button>
            </div>
          </>
        ) : (
          <form className="mt-3 space-y-2" onSubmit={submitNote}>
            <label className="field">Note<textarea autoFocus className="input mt-1.5 min-h-20 font-normal" maxLength={500} placeholder="Why is this on the list?" value={draft} onChange={(event) => setDraft(event.target.value)} /></label>
            <div className="flex gap-2">
              <button className="btn" disabled={busy || draft === (item.note ?? "")}>{busy ? "Saving…" : "Save note"}</button>
              <button className="btn-quiet" type="button" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </li>
  );
}
