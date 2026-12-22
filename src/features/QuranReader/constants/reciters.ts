export const reciters = [
    { value: 'ar.alafasy', label: 'Аль-Афаси', chapterReciterId: 7 },
    { value: 'ar.shaatree', label: 'Аш-Шатри', chapterReciterId: 4 },
    { value: 'ar.husary', label: 'Аль-Хусари', chapterReciterId: 6 },
  ]

export const reciterId = (value: string) =>
  (reciters.find(reciter => reciter.value === value) ?? reciters[0]).chapterReciterId

