import type { TimelineArtist, TimelinePeriod } from '$lib/types/timeline';
import type {
	ArtistGraphNode,
	HandleSide,
	MovementGraphNode,
	MovementHandle,
	PeriodGraphData,
	PeriodGraphEdge
} from './graph-types';

export const ARTIST_NODE_WIDTH = 184;
export const ARTIST_NODE_HEIGHT = 72;
export const MOVEMENT_NODE_WIDTH = 156;
export const MOVEMENT_NODE_HEIGHT = 64;

const GRAPH_PADDING_X = 130;
const GRAPH_PADDING_Y = 120;
const REGION_WIDTH = 680;
const REGION_HEIGHT = 430;
const REGION_GAP_X = 120;
const REGION_GAP_Y = 180;
const ARTIST_RADIUS_X = 238;
const ARTIST_RADIUS_Y = 138;

const movementColors: Record<string, string> = {
	'byzantine-gothic': '#d9a441',
	'early-renaissance': '#d9a441',
	'high-renaissance': '#62a7e8',
	'northern-renaissance': '#88ad55',
	baroque: '#c97945',
	rococo: '#b98bb6',
	'neoclassicism-romanticism': '#c88d4d',
	realism: '#829977',
	impressionism: '#679ac9',
	'post-impressionism': '#c6a14c',
	expressionism: '#cf7057',
	cubism: '#d3a740',
	surrealism: '#7483c8'
};

const fallbackMovementColor = '#7f9a91';

type ArtistPlacement = {
	artist: TimelineArtist;
	x: number;
	y: number;
	movementSide: HandleSide;
	artistSide: HandleSide;
	handleId: string;
};

export function createPeriodGraph(period: TimelinePeriod): PeriodGraphData {
	const columns = period.movements.length === 1 ? 1 : 2;
	const nodes: PeriodGraphData['nodes'] = [];
	const edges: PeriodGraphEdge[] = [];

	period.movements.forEach((movement, movementIndex) => {
		const column = movementIndex % columns;
		const row = Math.floor(movementIndex / columns);
		const regionX = GRAPH_PADDING_X + column * (REGION_WIDTH + REGION_GAP_X);
		const regionY = GRAPH_PADDING_Y + row * (REGION_HEIGHT + REGION_GAP_Y);
		const centerX = regionX + REGION_WIDTH / 2;
		const centerY = regionY + REGION_HEIGHT / 2;
		const color = movementColors[movement.id] ?? fallbackMovementColor;
		const movementNodeId = `movement-${movement.id}`;
		const placements = placeArtists(movement.artists, centerX, centerY);
		const handles = createMovementHandles(placements);

		const movementNode: MovementGraphNode = {
			id: movementNodeId,
			type: 'movement',
			position: {
				x: centerX - MOVEMENT_NODE_WIDTH / 2,
				y: centerY - MOVEMENT_NODE_HEIGHT / 2
			},
			width: MOVEMENT_NODE_WIDTH,
			height: MOVEMENT_NODE_HEIGHT,
			draggable: false,
			connectable: false,
			selectable: false,
			deletable: false,
			focusable: false,
			ariaLabel: `${movement.name} movement`,
			data: {
				kind: 'movement',
				movementId: movement.id,
				name: movement.name,
				color,
				handles
			}
		};

		nodes.push(movementNode);

		for (const placement of placements) {
			const artistNodeId = `artist-${placement.artist.id}`;
			const artistNode: ArtistGraphNode = {
				id: artistNodeId,
				type: 'artist',
				position: { x: placement.x, y: placement.y },
				width: ARTIST_NODE_WIDTH,
				height: ARTIST_NODE_HEIGHT,
				draggable: false,
				connectable: false,
				selectable: false,
				deletable: false,
				focusable: false,
				ariaLabel: `${placement.artist.name}, ${movement.name}`,
				data: {
					kind: 'artist',
					movementId: movement.id,
					movementName: movement.name,
					color,
					artist: placement.artist,
					handlePosition: placement.artistSide
				}
			};

			nodes.push(artistNode);
			edges.push({
				id: `${movementNodeId}-${artistNodeId}`,
				type: 'smoothstep',
				source: movementNodeId,
				target: artistNodeId,
				sourceHandle: placement.handleId,
				targetHandle: 'movement',
				animated: false,
				selectable: false,
				deletable: false,
				focusable: false,
				ariaLabel: `${movement.name} includes ${placement.artist.name}`,
				style: `stroke: ${color}; stroke-width: 1.35; opacity: 0.82;`
			});
		}
	});

	return { nodes, edges };
}

function placeArtists(
	artists: TimelineArtist[],
	centerX: number,
	centerY: number
): ArtistPlacement[] {
	return artists.map((artist, index) => {
		const angle = -Math.PI / 2 + (index * Math.PI * 2) / artists.length;
		const artistCenterX = centerX + Math.cos(angle) * ARTIST_RADIUS_X;
		const artistCenterY = centerY + Math.sin(angle) * ARTIST_RADIUS_Y;
		const movementSide = sideToward(centerX, centerY, artistCenterX, artistCenterY);

		return {
			artist,
			x: artistCenterX - ARTIST_NODE_WIDTH / 2,
			y: artistCenterY - ARTIST_NODE_HEIGHT / 2,
			movementSide,
			artistSide: oppositeSide(movementSide),
			handleId: `${movementSide}-${artist.id}`
		};
	});
}

function createMovementHandles(placements: ArtistPlacement[]): MovementHandle[] {
	const sideCounts = new Map<HandleSide, number>();
	const sideIndexes = new Map<HandleSide, number>();

	for (const placement of placements) {
		sideCounts.set(placement.movementSide, (sideCounts.get(placement.movementSide) ?? 0) + 1);
	}

	return placements.map((placement) => {
		const position = placement.movementSide;
		const index = sideIndexes.get(position) ?? 0;
		const count = sideCounts.get(position) ?? 1;
		sideIndexes.set(position, index + 1);

		return {
			id: placement.handleId,
			position,
			offset: ((index + 1) / (count + 1)) * 100
		};
	});
}

function sideToward(fromX: number, fromY: number, toX: number, toY: number): HandleSide {
	const deltaX = toX - fromX;
	const deltaY = toY - fromY;

	if (Math.abs(deltaX) > Math.abs(deltaY)) return deltaX > 0 ? 'right' : 'left';
	return deltaY > 0 ? 'bottom' : 'top';
}

function oppositeSide(side: HandleSide): HandleSide {
	if (side === 'top') return 'bottom';
	if (side === 'right') return 'left';
	if (side === 'bottom') return 'top';
	return 'right';
}
