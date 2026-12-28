'use client';

import dynamic from 'next/dynamic';
import { Loader2 } from 'lucide-react';
import type { BlockNoteEditorProps } from '@/components/admin/BlockNoteEditorInner';

const DynamicBlockNoteEditorInner = dynamic(
  () => import('@/components/admin/BlockNoteEditorInner'),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[260px] items-center justify-center gap-2 rounded-xl border border-[#d8c8e2] bg-[#faf8fc] text-sm font-semibold text-vioba-purple">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading editor...
      </div>
    ),
  },
);

export function BlockNoteEditor(props: BlockNoteEditorProps) {
  return <DynamicBlockNoteEditorInner {...props} />;
}
