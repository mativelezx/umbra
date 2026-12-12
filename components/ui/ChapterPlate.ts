export const chapterPlates = ['libro', 'laguna', 'lechuza', 'condor', 'salto'] as const;
export const chapterSeals = ['dawn', 'flight', 'moon', 'leaf', 'peak'] as const;
export function chapterPlate(chapter: number) {
  return `/sierras/${chapterPlates[chapter % chapterPlates.length]}.webp`;
}
