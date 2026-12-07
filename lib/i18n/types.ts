/**
 * Plural message: categories follow Intl.PluralRules. `other` is required;
 * Arabic dictionaries should provide zero/one/two/few/many/other.
 */
export interface PluralForms {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

/** Marks a dictionary entry as a plural message (keeps its type as PluralForms). */
export const plural = (forms: PluralForms): PluralForms => forms;

type Leaf = string | PluralForms;

/** Widens literal strings so other languages only need the same *shape*. */
export type DictionaryShape<T> = T extends string
  ? string
  : T extends PluralForms
    ? PluralForms
    : { [K in keyof T]: DictionaryShape<T[K]> };

type Join<K extends string, P extends string> = `${K}.${P}`;

/** Dot paths to plain-string leaves. */
export type MessageKey<T> = {
  [K in keyof T & string]: T[K] extends string
    ? K
    : T[K] extends PluralForms
      ? never
      : Join<K, MessageKey<T[K]>>;
}[keyof T & string];

/** Dot paths to plural leaves. */
export type PluralKey<T> = {
  [K in keyof T & string]: T[K] extends string
    ? never
    : T[K] extends PluralForms
      ? K
      : Join<K, PluralKey<T[K]>>;
}[keyof T & string];

export type Vars = Record<string, string | number>;

export type { Leaf };
