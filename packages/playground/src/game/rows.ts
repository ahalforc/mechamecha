/** Rows of the palette texture that never change hands: two for blinking, one for the land, one for each small monster, one for the houses. Paint of machines and kaiju takes the rows after `free`. */
export const ROW = { flash: 0, hurt: 1, ground: 2, wild: 3, town: 11, free: 12 } as const;
