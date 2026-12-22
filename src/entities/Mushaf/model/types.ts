export type MushafWord = {
    id: number;
    position: number;
    audio_url: string | null;
    char_type_name: string;
    text_uthmani: string;
    code_v2: string;
    line_number: number;
    page_number: number;
    translation: { text: string; language_name: string };
    transliteration: { text: string | null; language_name: string };
    verse_number: number;
    verse_key?: string;
    isLastInVerse?: boolean;
  };

export interface MushafChapter {
  id: number
  name_arabic: string
  bismillah_pre: boolean
  pages: number[]
}
  
  
  export interface MushafVerse {
    id: number;
    verse_number: number;
    verse_key: string;
    text_uthmani: string;
    page_number: number;
    juz_number: number;
    hizb_number: number;
    rub_el_hizb_number: number;
    words: MushafWord[];
  }
  
  export interface MushafPageData {
    verses: MushafVerse[];
    pagination: {
      per_page: number;
      current_page: number;
      next_page: number | null;
      total_pages: number;
      total_records: number;
    };
  }
