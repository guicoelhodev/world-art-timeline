export type ImageSource = 'commons' | 'enwiki';

export type ArtworkImageOverride =
	| string
	| {
			source: ImageSource;
			file: string;
	  };

export type ArtistRoomOverride = {
	includeEnwikiWithoutCommons?: boolean;
	imageSourceOrder?: ImageSource[];
	preferredTypeIds?: string[];
	excludeTypeIds?: string[];
	artworkIds?: string[];
	excludeArtworkIds?: string[];
	imageFiles?: Record<string, ArtworkImageOverride>;
};

export const artistRoomOverrides: Record<string, ArtistRoomOverride> = {
	Q762: {
		artworkIds: ['Q12418'],
		imageFiles: {
			Q12418: 'Mona Lisa, by Leonardo da Vinci, from C2RMF retouched.jpg'
		}
	},
	Q5592: {
		preferredTypeIds: ['Q860861', 'Q179700', 'Q22669139', 'Q3305213'],
		excludeArtworkIds: ['Q2943']
	},
	Q5597: {
		excludeArtworkIds: ['Q875686', 'Q249449']
	},
	Q5593: {
		includeEnwikiWithoutCommons: true,
		imageSourceOrder: ['enwiki', 'commons'],
		preferredTypeIds: ['Q3305213'],
		excludeTypeIds: ['Q860861', 'Q179700', 'Q557141', 'Q219423'],
		artworkIds: ['Q175036', 'Q910199', 'Q3228112', 'Q3267954'],
		excludeArtworkIds: ['Q5792254', 'Q3713986', 'Q112679010']
	},
	Q153793: {
		includeEnwikiWithoutCommons: true,
		imageSourceOrder: ['enwiki', 'commons'],
		preferredTypeIds: ['Q3305213'],
		excludeArtworkIds: ['Q3580243']
	},
	Q5577: {
		includeEnwikiWithoutCommons: true,
		imageSourceOrder: ['enwiki', 'commons'],
		preferredTypeIds: ['Q3305213'],
		excludeTypeIds: ['Q860861', 'Q179700', 'Q557141', 'Q80793', 'Q131514'],
		artworkIds: ['Q25729', 'Q167536', 'Q172354', 'Q2663568'],
		excludeArtworkIds: ['Q17530764', 'Q122397949', 'Q18175799', 'Q98399009', 'Q136701577']
	},
	Q7836: {
		includeEnwikiWithoutCommons: true,
		imageSourceOrder: ['enwiki', 'commons'],
		preferredTypeIds: ['Q3305213'],
		excludeTypeIds: ['Q219423'],
		artworkIds: ['Q1061035', 'Q1151384', 'Q663481', 'Q3230453']
	},
	Q152384: {
		includeEnwikiWithoutCommons: true,
		imageSourceOrder: ['enwiki', 'commons'],
		preferredTypeIds: ['Q3305213'],
		excludeTypeIds: ['Q219423', 'Q557141'],
		artworkIds: ['Q1192436', 'Q782079', 'Q1781689', 'Q11924520'],
		excludeArtworkIds: [
			'Q2600804',
			'Q2601281',
			'Q2982202',
			'Q16160869',
			'Q18696668',
			'Q20100734',
			'Q51954576'
		]
	}
};
