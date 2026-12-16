export type EmbedProvider =
  | 'Box.com'
  | 'Google Drive'
  | 'Google Docs'
  | 'Google Slides'
  | 'Google Sheets'
  | 'OneDrive'
  | 'Office Online'
  | 'PDF'
  | 'External';

export interface ResolvedDocumentEmbed {
  provider: EmbedProvider;
  format: string;
  embedUrl: string | null;
  openUrl: string;
  embeddable: boolean;
}

function safeDecodePath(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

/**
 * Normalizes a share or direct file URL (Box.com, Google Drive/Docs/Slides/Sheets,
 * OneDrive/SharePoint, or direct PDF/Word/PPT/Excel links) into an embeddable viewer URL.
 */
export function resolveDocumentEmbed(
  rawUrl: string,
  formatHint?: string,
): ResolvedDocumentEmbed {
  const url = (rawUrl || '').trim();
  const cleanHint = formatHint?.trim();

  if (!url) {
    return {
      provider: 'External',
      format: cleanHint || 'Document',
      embedUrl: null,
      openUrl: '',
      embeddable: false,
    };
  }

  let parsed: URL | null = null;
  try {
    parsed = new URL(url);
  } catch {
    parsed = null;
  }

  if (parsed) {
    const hostname = parsed.hostname.toLowerCase();
    const pathname = parsed.pathname;

    // 1. Box.com (priority) — supports app.box.com and custom *.box.com subdomains
    if (/(?:^|\.)box\.com$/i.test(hostname)) {
      const alreadyEmbed = pathname.match(/\/embed\/s\/([a-zA-Z0-9_-]+)/);
      if (alreadyEmbed) {
        return {
          provider: 'Box.com',
          format: cleanHint || 'PDF / Document',
          embedUrl: url,
          openUrl: url,
          embeddable: true,
        };
      }

      const shareMatch = pathname.match(/\/s\/([a-zA-Z0-9_-]+)/);
      if (shareMatch) {
        return {
          provider: 'Box.com',
          format: cleanHint || 'PDF / Document',
          embedUrl: `https://${parsed.host}/embed/s/${shareMatch[1]}?showItemFeedActions=false&showParentPath=false`,
          openUrl: url,
          embeddable: true,
        };
      }
    }

    // 2. Google Drive file share links
    if (hostname === 'drive.google.com') {
      const fileMatch = pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
      const id = fileMatch?.[1] || parsed.searchParams.get('id');
      if (id) {
        return {
          provider: 'Google Drive',
          format: cleanHint || 'Document',
          embedUrl: `https://drive.google.com/file/d/${id}/preview`,
          openUrl: url,
          embeddable: true,
        };
      }
    }

    // 3. Google Docs / Slides / Sheets
    if (hostname === 'docs.google.com') {
      const docMatch = pathname.match(/\/document\/d\/([a-zA-Z0-9_-]+)/);
      if (docMatch) {
        return {
          provider: 'Google Docs',
          format: cleanHint || 'Word / Doc',
          embedUrl: `https://docs.google.com/document/d/${docMatch[1]}/preview`,
          openUrl: url,
          embeddable: true,
        };
      }

      const slideMatch = pathname.match(/\/presentation\/d\/([a-zA-Z0-9_-]+)/);
      if (slideMatch) {
        return {
          provider: 'Google Slides',
          format: cleanHint || 'PowerPoint / Slides',
          embedUrl: `https://docs.google.com/presentation/d/${slideMatch[1]}/embed?start=false&loop=false&delayms=3000`,
          openUrl: url,
          embeddable: true,
        };
      }

      const sheetMatch = pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
      if (sheetMatch) {
        return {
          provider: 'Google Sheets',
          format: cleanHint || 'Spreadsheet',
          embedUrl: `https://docs.google.com/spreadsheets/d/${sheetMatch[1]}/htmlembed`,
          openUrl: url,
          embeddable: true,
        };
      }
    }

    // 4. OneDrive / SharePoint embed URLs
    if (/(?:^|\.)onedrive\.live\.com$/i.test(hostname) || /\.sharepoint\.com$/i.test(hostname)) {
      const action = parsed.searchParams.get('action')?.toLowerCase();
      if (pathname.toLowerCase().includes('/embed') || action === 'embedview') {
        return {
          provider: 'OneDrive',
          format: cleanHint || 'Document',
          embedUrl: url,
          openUrl: url,
          embeddable: true,
        };
      }
    }

    // 5. Direct Office files (.doc, .docx, .ppt, .pptx, .xls, .xlsx)
    const decodedPath = safeDecodePath(pathname).toLowerCase();
    if (/\.(docx?|pptx?|xlsx?)$/.test(decodedPath)) {
      const detectedFormat = /\.pptx?$/.test(decodedPath)
        ? 'PowerPoint'
        : /\.xlsx?$/.test(decodedPath)
          ? 'Excel'
          : 'Word';
      return {
        provider: 'Office Online',
        format: cleanHint || detectedFormat,
        embedUrl: `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`,
        openUrl: url,
        embeddable: true,
      };
    }

    // 6. Direct PDF files
    if (decodedPath.endsWith('.pdf') || cleanHint?.toUpperCase() === 'PDF') {
      return {
        provider: 'PDF',
        format: 'PDF',
        embedUrl: `${url}${url.includes('#') ? '' : '#view=FitH'}`,
        openUrl: url,
        embeddable: true,
      };
    }
  } else if (cleanHint?.toUpperCase() === 'PDF') {
    return {
      provider: 'PDF',
      format: 'PDF',
      embedUrl: `${url}${url.includes('#') ? '' : '#view=FitH'}`,
      openUrl: url,
      embeddable: true,
    };
  }

  return {
    provider: 'External',
    format: cleanHint || 'Document',
    embedUrl: null,
    openUrl: url,
    embeddable: false,
  };
}

/**
 * Strips leftover WordPress dFlip shortcodes and empty placeholder figure/paragraph tags.
 */
export function sanitizeLegacyResourceHtml(html: string | undefined): string {
  if (!html) return '';
  return html
    .replace(/\[\/?dflip[^\]]*\]/gi, '')
    .replace(/<figure>\s*<\/figure>/gi, '')
    .replace(/<p>(?:\s|&nbsp;)*<\/p>/gi, '')
    .trim();
}

/**
 * Returns true if HTML contains readable text or embedded media elements.
 */
export function hasMeaningfulHtml(html: string): boolean {
  if (!html) return false;
  if (/<(?:img|iframe|table|video|audio)\b/i.test(html) || /data-doc-embed\b/i.test(html)) {
    return true;
  }
  const text = html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  return text.length > 0;
}
