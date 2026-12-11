<script module lang="ts">
	import { BoxGeometry, MeshLambertMaterial } from 'three';

	const sharedButtonGeometry = new BoxGeometry(1.08, 0.34, 0.08);
	const defaultButtonMaterial = new MeshLambertMaterial({ color: '#2b2118' });
	const focusedButtonMaterial = new MeshLambertMaterial({ color: '#c58b2d' });
</script>

<script lang="ts">
	import { T } from '@threlte/core';
	import { Text } from '@threlte/extras';
	import type { RoomNavigationTarget } from '$lib/types/room-navigation';

	let {
		label,
		target,
		position,
		focused
	}: {
		label: string;
		target: RoomNavigationTarget;
		position: [number, number, number];
		focused: boolean;
	} = $props();
</script>

<T.Group {position} userData={{ roomNavigationTarget: target }}>
	<T.Mesh userData={{ roomNavigationTarget: target, raycastTarget: true }}>
		<T is={sharedButtonGeometry} dispose={false} />
		<T is={focused ? focusedButtonMaterial : defaultButtonMaterial} dispose={false} />
	</T.Mesh>
	<Text
		text={label}
		position={[0, 0, 0.055]}
		fontSize={0.1}
		anchorX="center"
		anchorY="middle"
		textAlign="center"
		lineHeight={1.15}
		color={focused ? '#fff8ec' : '#e7dfd2'}
		letterSpacing={0.02}
		depthOffset={-1}
	/>
</T.Group>
