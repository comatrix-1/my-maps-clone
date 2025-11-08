export const parseKmlColor = (kmlColor: string): string => {
  if (!kmlColor) return '#3388ff'; // Default color if none specified
  
  // KML colors are in AABBGGRR format (alpha, blue, green, red)
  const a = parseInt(kmlColor.substring(0, 2), 16) / 255;
  const b = parseInt(kmlColor.substring(2, 4), 16);
  const g = parseInt(kmlColor.substring(4, 6), 16);
  const r = parseInt(kmlColor.substring(6, 8), 16);
  
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};