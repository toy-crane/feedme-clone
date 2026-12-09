"use client";

import { SaveArticleButton } from "@/features/saved-articles";
import { Converter } from "@/features/url-to-markdown";

// Composes the converter with saving; the two features stay unaware of each other.
export function HomeConverter({ signedIn }: { signedIn: boolean }) {
  return (
    <Converter
      resultAction={(article) => <SaveArticleButton article={article} signedIn={signedIn} />}
    />
  );
}
