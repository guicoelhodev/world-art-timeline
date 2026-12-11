import baroqueRococoImage from '$lib/assets/periods/baroque-rococo.webp';
import medievalImage from '$lib/assets/periods/medieval.webp';
import modernismImage from '$lib/assets/periods/modernism.webp';
import nineteenthCenturyImage from '$lib/assets/periods/nineteenth-century.webp';
import renaissanceImage from '$lib/assets/periods/renaissance.webp';

export type PeriodVisual = {
	imageUrl: string;
	artworkTitle: string;
	creator: string;
	credit: string;
	license: string;
	licenseUrl: string;
	sourceUrl: string;
};

const publicDomainMark = 'https://creativecommons.org/publicdomain/mark/1.0/';

export const periodVisuals: Record<string, PeriodVisual> = {
	medieval: {
		imageUrl: medievalImage,
		artworkTitle: 'Rucellai Madonna',
		creator: 'Duccio di Buoninsegna',
		credit: 'Google Art Project via Wikimedia Commons',
		license: 'Public domain',
		licenseUrl: publicDomainMark,
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:Duccio_-_Maest%C3%A0_-_Google_Art_Project.jpg'
	},
	renaissance: {
		imageUrl: renaissanceImage,
		artworkTitle: 'Mona Lisa',
		creator: 'Leonardo da Vinci',
		credit: 'C2RMF via Wikimedia Commons',
		license: 'Public domain',
		licenseUrl: publicDomainMark,
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg'
	},
	'baroque-rococo': {
		imageUrl: baroqueRococoImage,
		artworkTitle: 'Girl with a Pearl Earring',
		creator: 'Johannes Vermeer',
		credit: 'Mauritshuis via Wikimedia Commons',
		license: 'Public domain',
		licenseUrl: publicDomainMark,
		sourceUrl: 'https://commons.wikimedia.org/wiki/File:1665_Girl_with_a_Pearl_Earring.jpg'
	},
	'nineteenth-century': {
		imageUrl: nineteenthCenturyImage,
		artworkTitle: 'Wanderer above the Sea of Fog',
		creator: 'Caspar David Friedrich',
		credit: 'Hamburger Kunsthalle via Wikimedia Commons',
		license: 'Public domain',
		licenseUrl: publicDomainMark,
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:Caspar_David_Friedrich_-_Wanderer_above_the_sea_of_fog.jpg'
	},
	modernism: {
		imageUrl: modernismImage,
		artworkTitle: 'The Kiss',
		creator: 'Gustav Klimt',
		credit: 'Google Cultural Institute via Wikimedia Commons',
		license: 'Public domain',
		licenseUrl: publicDomainMark,
		sourceUrl:
			'https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg'
	}
};
