export type ArtistRoomOverride = {
	artworkIds?: string[];
	excludeArtworkIds?: string[];
	imageFiles?: Record<string, string>;
};

export const artistRoomOverrides: Record<string, ArtistRoomOverride> = {
	Q762: {
		artworkIds: ['Q12418'],
		imageFiles: {
			Q12418: 'Mona Lisa, by Leonardo da Vinci, from C2RMF retouched.jpg'
		}
	}
};
