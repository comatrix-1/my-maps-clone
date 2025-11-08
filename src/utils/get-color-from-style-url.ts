export const getColorFromStyleUrl = (styleUrl: string): string | null => {
    const colorMatch = styleUrl.match(/#line-([A-F0-9]{6})/i);
    if (colorMatch && colorMatch[1]) {
        return `#${colorMatch[1]}`;
    }
    return null;
};