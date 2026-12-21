export const questionImagePrefix = "/media/questions/";
export const maxImageBytes = 4 * 1024 * 1024;
export function isQuestionImageName(name: string) {
  return name.length === 69 && /^[a-f0-9]{64}\.webp$/.test(name);
}
