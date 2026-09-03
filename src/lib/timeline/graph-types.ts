import type { Edge, Node } from '@xyflow/svelte';
import type { TimelineArtist } from '$lib/types/timeline';

export type HandleSide = 'top' | 'right' | 'bottom' | 'left';

export type MovementHandle = {
	id: string;
	position: HandleSide;
	offset: number;
};

export type MovementNodeData = {
	kind: 'movement';
	movementId: string;
	name: string;
	color: string;
	handles: MovementHandle[];
};

export type ArtistHighlightHandler = (movementId: string | null, artistId?: string) => void;

export type ArtistNodeData = {
	kind: 'artist';
	movementId: string;
	movementName: string;
	color: string;
	artist: TimelineArtist;
	handlePosition: HandleSide;
	onHighlight?: ArtistHighlightHandler;
};

export type MovementGraphNode = Node<MovementNodeData, 'movement'>;
export type ArtistGraphNode = Node<ArtistNodeData, 'artist'>;
export type PeriodGraphNode = MovementGraphNode | ArtistGraphNode;
export type PeriodGraphEdge = Edge<Record<string, never>, 'smoothstep'>;

export type PeriodGraphData = {
	nodes: PeriodGraphNode[];
	edges: PeriodGraphEdge[];
};
