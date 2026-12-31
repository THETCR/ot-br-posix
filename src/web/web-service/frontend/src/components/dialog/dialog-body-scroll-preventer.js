const isPrevented = new Set();
let previousDocumentWidth = '';
let isDocumentWidthChanged = false;
let previousDocumentStyles = {overflow: '', height: ''};

function prevent(key) {
  if (isPrevented.has(key)) {
    return;
  }

  isPrevented.add(key);

  if (isPrevented.size > 1) {
    return;
  }

  const {documentElement} = document;
  const documentHasScroll = documentElement.scrollHeight > window.innerHeight
    || getComputedStyle(documentElement).overflowY === 'scroll';
  // The scrollbar-width package has no types: the document's own scrollbar is measured, before it is hidden
  const scrollWidth = window.innerWidth - documentElement.clientWidth;
  // .documentWithoutScroll: a document-level class is out of a shadow root's reach, so its rules are inline
  previousDocumentStyles = {overflow: documentElement.style.overflow, height: documentElement.style.height};
  documentElement.style.overflow = 'hidden';
  documentElement.style.height = '100%';

  const {scrollbarGutter} = getComputedStyle(documentElement);

  if (documentHasScroll && scrollWidth > 0 && !(scrollbarGutter === 'stable' || scrollbarGutter === 'both-edges')) {
    previousDocumentWidth = documentElement.style.width;
    isDocumentWidthChanged = true;
    documentElement.style.width = `calc(100% - ${scrollWidth}px)`;
  }
}

function reset(key) {
  if (!isPrevented.size) {
    return;
  }

  isPrevented.delete(key);

  if (isPrevented.size) {
    return;
  }

  const {documentElement} = document;
  documentElement.style.overflow = previousDocumentStyles.overflow;
  documentElement.style.height = previousDocumentStyles.height;

  if (isDocumentWidthChanged) {
    documentElement.style.width = previousDocumentWidth;
    isDocumentWidthChanged = false;
  }
}

export function preventerFactory(key) {
  const preventerKey = !key
    ? Math.random()
    : key;

  return {
    prevent: () => {
      prevent(preventerKey);
    },
    reset: () => {
      reset(preventerKey);
    },
  };
}

export default preventerFactory('default-preventer');
