<script module lang="ts">
	import { MeshLambertMaterial, PlaneGeometry } from 'three';

	const floorGeometry = new PlaneGeometry(14, 30);
	const shortWallGeometry = new PlaneGeometry(14, 6);
	const longWallGeometry = new PlaneGeometry(30, 6);
	const floorMaterial = new MeshLambertMaterial({ color: '#9e9990' });
	const wallMaterial = new MeshLambertMaterial({ color: '#d6d1c6' });
</script>

<script lang="ts">
	import { T } from '@threlte/core';
</script>

<T.Mesh position={[0, 0, 0]} rotation.x={-Math.PI / 2}>
	<T is={floorGeometry} dispose={false} />
	<T is={floorMaterial} dispose={false} />
</T.Mesh>

<T.Mesh position={[0, 6, 0]} rotation.x={Math.PI / 2}>
	<T is={floorGeometry} dispose={false} />
	<T is={wallMaterial} dispose={false} />
</T.Mesh>

<T.Mesh position={[0, 3, -15]}>
	<T is={shortWallGeometry} dispose={false} />
	<T is={wallMaterial} dispose={false} />
</T.Mesh>

<T.Mesh position={[-6, 3, 0]} rotation.y={Math.PI / 2}>
	<T is={longWallGeometry} dispose={false} />
	<T is={wallMaterial} dispose={false} />
</T.Mesh>

<T.Mesh position={[6, 3, 0]} rotation.y={-Math.PI / 2}>
	<T is={longWallGeometry} dispose={false} />
	<T is={wallMaterial} dispose={false} />
</T.Mesh>

<T.Mesh position={[0, 3, 15]} rotation.y={Math.PI}>
	<T is={shortWallGeometry} dispose={false} />
	<T is={wallMaterial} dispose={false} />
</T.Mesh>
