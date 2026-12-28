'use client';

import '@blocknote/mantine/style.css';

import { useEffect, useMemo, useRef, useState } from 'react';
import { BlockNoteSchema, defaultBlockSpecs, type PartialBlock } from '@blocknote/core';
import {
  filterSuggestionItems,
  insertOrUpdateBlockForSlashMenu,
} from '@blocknote/core/extensions';
import { BlockNoteView } from '@blocknote/mantine';
import {
  SuggestionMenuController,
  createReactBlockSpec,
  getDefaultReactSlashMenuItems,
  useCreateBlockNote,
  type DefaultReactSuggestionItem,
} from '@blocknote/react';
import { Eye, EyeOff, FileText, Image as ImageIcon } from 'lucide-react';
import { MediaPickerModal } from '@/components/admin/MediaPickerModal';
import { DocumentEmbedViewer } from '@/components/public/DocumentEmbedViewer';
import { resolveDocumentEmbed } from '@/lib/embed';
import { uploadMediaAsset } from '@/lib/media-upload';
import type { MediaDoc } from '@/types/cms';

export interface BlockNoteEditorProps {
  initialBlocks?: unknown[];
  initialHtml?: string;
  locale?: 'vi' | 'en';
  uploadedBy: string;
  onChange: (payload: { blocks: unknown[]; html: string }) => void;
}

const createDocumentEmbedBlock = createReactBlockSpec(
  {
    type: 'documentEmbed',
    propSchema: {
      url: { default: '' },
      title: { default: '' },
      format: { default: '' },
      height: { default: '' },
    },
    content: 'none',
  },
  {
    parse: (element) => {
      if (element.tagName === 'DIV' && element.hasAttribute('data-doc-embed')) {
        return {
          url: element.getAttribute('data-url') || '',
          title: element.getAttribute('data-title') || '',
          format: element.getAttribute('data-format') || '',
          height: element.getAttribute('data-height') || '',
        };
      }
      return undefined;
    },
    render: (props) => {
      const { block, editor } = props;
      const [showPreview, setShowPreview] = useState(Boolean(block.props.url));
      const resolved = resolveDocumentEmbed(block.props.url, block.props.format || undefined);
      const parsedHeight = block.props.height ? Number(block.props.height) : undefined;
      const safeHeight =
        parsedHeight && Number.isFinite(parsedHeight) && parsedHeight >= 240
          ? parsedHeight
          : undefined;

      const updateProp = (
        key: 'url' | 'title' | 'format' | 'height',
        value: string,
      ) => {
        editor.updateBlock(block, {
          props: {
            ...block.props,
            [key]: value,
          },
        });
      };

      return (
        <div
          contentEditable={false}
          className="my-2 w-full rounded-xl border border-[#d8c8e2] bg-[#faf8fc] p-4 font-sans text-vioba-ink"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-vioba-purple text-white">
                <FileText className="h-4 w-4" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wide text-vioba-purple">
                Document Embed Block
              </span>
              {block.props.url ? (
                <span className="rounded-md bg-sky-100 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                  {resolved.provider}
                </span>
              ) : null}
            </div>

            {block.props.url ? (
              <button
                type="button"
                onClick={() => setShowPreview((prev) => !prev)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1 text-xs font-bold text-vioba-purple hover:bg-vioba-lavender/50"
              >
                {showPreview ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    Hide preview
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </>
                )}
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-vioba-muted">
                Document URL (Box.com, Google Drive, OneDrive, PDF/Office)
              </label>
              <input
                type="url"
                value={block.props.url}
                onChange={(e) => updateProp('url', e.target.value)}
                placeholder="https://app.box.com/s/..."
                className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-vioba-muted">
                Display Title
              </label>
              <input
                type="text"
                value={block.props.title}
                onChange={(e) => updateProp('title', e.target.value)}
                placeholder="Report title..."
                className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-vioba-muted">
                  Format (opt)
                </label>
                <input
                  type="text"
                  value={block.props.format}
                  onChange={(e) => updateProp('format', e.target.value)}
                  placeholder="PDF"
                  className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-vioba-muted">
                  Height px (opt)
                </label>
                <input
                  type="number"
                  min={240}
                  value={block.props.height}
                  onChange={(e) => updateProp('height', e.target.value)}
                  placeholder="640"
                  className="w-full rounded-lg border border-[#d8c8e2] bg-white px-3 py-1.5 text-xs outline-none focus:border-vioba-purple"
                />
              </div>
            </div>
          </div>

          {showPreview && block.props.url ? (
            <div className="mt-3">
              <DocumentEmbedViewer
                url={block.props.url}
                title={block.props.title || undefined}
                format={block.props.format || undefined}
                height={safeHeight}
              />
            </div>
          ) : null}
        </div>
      );
    },
    toExternalHTML: (props) => {
      const { block } = props;
      return (
        <div
          data-doc-embed="true"
          data-url={block.props.url || ''}
          data-title={block.props.title || ''}
          data-format={block.props.format || ''}
          data-height={block.props.height || ''}
        />
      );
    },
  },
);

const viobaSchema = BlockNoteSchema.create({
  blockSpecs: {
    ...defaultBlockSpecs,
    documentEmbed: createDocumentEmbedBlock(),
  },
});

export default function BlockNoteEditorInner({
  initialBlocks,
  initialHtml,
  locale = 'vi',
  uploadedBy,
  onChange,
}: BlockNoteEditorProps) {
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);
  const hydratedHtmlRef = useRef(false);
  const debounceTimerRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const hasInitialBlocks =
    Array.isArray(initialBlocks) && initialBlocks.length > 0;

  const safeInitialContent = useMemo(
    () =>
      hasInitialBlocks
        ? (initialBlocks as PartialBlock<
            typeof viobaSchema.blockSchema,
            typeof viobaSchema.inlineContentSchema,
            typeof viobaSchema.styleSchema
          >[])
        : undefined,
    // Intentionally memoized once per mount (editor is keyed by `${doc.id}-${locale}`)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const editor = useCreateBlockNote({
    schema: viobaSchema,
    initialContent: safeInitialContent,
    uploadFile: async (file: File) => {
      const uploaded = await uploadMediaAsset({
        file,
        uploadedBy,
      });
      return uploaded.url;
    },
  });

  // Fallback hydration from HTML when a document has HTML but empty blocks[]
  useEffect(() => {
    if (hydratedHtmlRef.current || hasInitialBlocks) return;
    if (!initialHtml || !initialHtml.trim()) return;
    hydratedHtmlRef.current = true;

    let cancelled = false;
    async function hydrate() {
      try {
        const parsed = await editor.tryParseHTMLToBlocks(initialHtml || '');
        if (!cancelled && parsed.length > 0) {
          editor.replaceBlocks(editor.document, parsed);
        }
      } catch {
        // Leave editor empty if legacy HTML cannot be parsed
      }
    }
    void hydrate();
    return () => {
      cancelled = true;
    };
  }, [editor, hasInitialBlocks, initialHtml]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const handleEditorChange = () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      void (async () => {
        const html = await editor.blocksToHTMLLossy(editor.document);
        onChangeRef.current({
          blocks: editor.document,
          html,
        });
      })();
    }, 250);
  };

  const insertDocumentEmbedBlock = () => {
    insertOrUpdateBlockForSlashMenu(editor, {
      type: 'documentEmbed',
      props: {
        url: '',
        title: '',
        format: '',
        height: '',
      },
    });
  };

  const handleMediaSelect = (media: MediaDoc) => {
    insertOrUpdateBlockForSlashMenu(editor, {
      type: 'image',
      props: {
        url: media.url,
        caption: (locale === 'en' ? media.altEn : media.altVi) || media.altVi || '',
      },
    });
  };

  const getCustomSlashMenuItems = async (
    query: string,
  ): Promise<DefaultReactSuggestionItem[]> => {
    const defaults = getDefaultReactSlashMenuItems(editor);
    const customItems: DefaultReactSuggestionItem[] = [
      {
        title: 'Document Embed',
        subtext: 'Embed Box.com, Google Drive, OneDrive, or PDF/Office link',
        aliases: ['document', 'pdf', 'box', 'embed', 'drive', 'tailieu', 'doc'],
        group: 'Media',
        icon: <FileText className="h-4 w-4 text-vioba-purple" />,
        onItemClick: insertDocumentEmbedBlock,
      },
      {
        title: 'Image from Media Library',
        subtext: 'Choose or upload a WebP image from your Media Library',
        aliases: ['media', 'library', 'gallery', 'anh', 'image'],
        group: 'Media',
        icon: <ImageIcon className="h-4 w-4 text-vioba-purple" />,
        onItemClick: () => setMediaPickerOpen(true),
      },
    ];
    return filterSuggestionItems([...defaults, ...customItems], query);
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#d8c8e2] bg-white">
      {/* Quick-insert toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ebdfd2] bg-[#faf8fc] px-3 py-2">
        <span className="text-[11px] font-semibold text-vioba-muted">
          Type <code className="rounded bg-white px-1 py-0.5 font-mono text-vioba-purple">/</code>{' '}
          for blocks or drag handles to reorder
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setMediaPickerOpen(true)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1 text-[11px] font-bold text-vioba-purple transition hover:bg-vioba-lavender/50"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Insert Image
          </button>
          <button
            type="button"
            onClick={insertDocumentEmbedBlock}
            className="inline-flex items-center gap-1 rounded-lg border border-[#d8c8e2] bg-white px-2.5 py-1 text-[11px] font-bold text-vioba-purple transition hover:bg-vioba-lavender/50"
          >
            <FileText className="h-3.5 w-3.5" />
            Insert Document
          </button>
        </div>
      </div>

      {/* BlockNote Canvas */}
      <div className="min-h-[320px] py-3">
        <BlockNoteView
          editor={editor}
          theme="light"
          slashMenu={false}
          onChange={handleEditorChange}
        >
          <SuggestionMenuController
            triggerCharacter="/"
            getItems={getCustomSlashMenuItems}
          />
        </BlockNoteView>
      </div>

      <MediaPickerModal
        open={mediaPickerOpen}
        onClose={() => setMediaPickerOpen(false)}
        onSelect={handleMediaSelect}
        accept="images"
        title="Insert Image from Media Library"
      />
    </div>
  );
}
