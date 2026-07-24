import { useEffect } from 'react';
import { useUiStore } from '../stores/ui-store';
import { translateArabicText } from './legacy-translations';

const originalText = new WeakMap<Text, string>();
const originalAttributes = new WeakMap<Element, Map<string, string>>();
const translatedAttributes = ['placeholder', 'title', 'aria-label'] as const;

function processTextNode(node: Text, locale: 'ar' | 'en') {
  const current = node.nodeValue ?? '';
  let original = originalText.get(node);

  if (!original && /[\u0600-\u06ff]/u.test(current)) {
    original = current;
    originalText.set(node, current);
  }

  if (!original) return;
  const next = locale === 'en' ? translateArabicText(original) : original;
  if (node.nodeValue !== next) node.nodeValue = next;
}

function processElement(element: Element, locale: 'ar' | 'en') {
  let stored = originalAttributes.get(element);

  for (const attribute of translatedAttributes) {
    const current = element.getAttribute(attribute);
    if (!current) continue;

    if (!stored && /[\u0600-\u06ff]/u.test(current)) {
      stored = new Map<string, string>();
      originalAttributes.set(element, stored);
    }

    if (stored && !stored.has(attribute) && /[\u0600-\u06ff]/u.test(current)) {
      stored.set(attribute, current);
    }

    const original = stored?.get(attribute);
    if (!original) continue;
    const next = locale === 'en' ? translateArabicText(original) : original;
    if (current !== next) element.setAttribute(attribute, next);
  }
}

function processTree(root: Node, locale: 'ar' | 'en') {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, locale);
    return;
  }

  if (root.nodeType === Node.ELEMENT_NODE) {
    processElement(root as Element, locale);
  }

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  );

  let current: Node | null = walker.nextNode();
  while (current) {
    if (current.nodeType === Node.TEXT_NODE) {
      processTextNode(current as Text, locale);
    } else {
      processElement(current as Element, locale);
    }
    current = walker.nextNode();
  }
}

/**
 * Compatibility layer for legacy screens that were originally authored with
 * Arabic literals. New screens should use i18next keys directly.
 */
export function LegacyTranslationBridge() {
  const locale = useUiStore((state) => state.locale);

  useEffect(() => {
    const root = document.body;

    let applying = false;
    const apply = (node: Node = root) => {
      if (applying) return;
      applying = true;
      try {
        processTree(node, locale);
      } finally {
        applying = false;
      }
    };

    apply();

    const observer = new MutationObserver((mutations) => {
      if (applying) return;
      for (const mutation of mutations) {
        if (mutation.type === 'characterData' || mutation.type === 'attributes') {
          apply(mutation.target);
          continue;
        }
        for (const node of mutation.addedNodes) apply(node);
      }
    });

    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [...translatedAttributes],
    });

    return () => observer.disconnect();
  }, [locale]);

  return null;
}
