export const dealLabel = (label?: string | string[] | null): string[] => {
  if (!label) return [];
  return Array.isArray(label) ? label : label.split(',');
};
