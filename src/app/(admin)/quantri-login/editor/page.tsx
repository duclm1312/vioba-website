'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { ContentEditorView } from '@/components/admin/ContentEditorView';
import {
  getDocById,
  type EditableCollectionId,
} from '@/lib/admin-firestore';
import { ADMIN_BASE_PATH, adminPath } from '@/lib/admin-routes';
import { CONTENT_COLLECTIONS } from '@/lib/collections';
import type { BaseContentDoc } from '@/types/cms';

const VALID_COLLECTIONS = new Set<EditableCollectionId>([
  'posts',
  'courses',
  'resources',
  'pages',
]);

function EditorContent() {
  const searchParams = useSearchParams();
  const rawCollection = searchParams.get('collection') || '';
  const id = searchParams.get('id') || '';

  const isValidCollection = VALID_COLLECTIONS.has(
    rawCollection as EditableCollectionId,
  );
  const collection = rawCollection as EditableCollectionId;

  const [docData, setDocData] = useState<BaseContentDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isValidCollection || !id) {
      setLoading(false);
      setError('Missing or invalid collection/id query parameters.');
      return;
    }

    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const fetched = await getDocById<BaseContentDoc>(collection, id);
        if (!active) return;
        if (!fetched) {
          setError(`Document "${id}" was not found in "${collection}".`);
        } else {
          setDocData(fetched);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : 'Failed to load document.',
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [collection, id, isValidCollection]);

  const backHref = isValidCollection ? adminPath(collection) : ADMIN_BASE_PATH;
  const backLabel = isValidCollection
    ? `Back to ${CONTENT_COLLECTIONS[collection].labelEn}`
    : 'Back to Dashboard';

  if (loading) {
    return (
      <div className="flex min-h-[280px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
        <Loader2 className="h-5 w-5 animate-spin" />
        Loading document...
      </div>
    );
  }

  if (error || !docData) {
    return (
      <div className="space-y-4">
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-vioba-purple hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800">
          {error || 'Document not found.'}
        </div>
      </div>
    );
  }

  return (
    <ContentEditorView
      key={`${collection}-${docData.id}`}
      collection={collection}
      initialDoc={docData}
    />
  );
}

export default function AdminEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[280px] items-center justify-center gap-2 text-sm font-semibold text-vioba-purple">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading editor...
        </div>
      }
    >
      <EditorContent />
    </Suspense>
  );
}
