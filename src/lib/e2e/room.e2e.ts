import { expect, test } from '@playwright/test';

const testTexture = `
	<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
		<rect width="400" height="400" fill="#ff00ff" />
		<rect width="200" height="200" fill="#00ffff" />
		<rect x="200" y="200" width="200" height="200" fill="#00ffff" />
	</svg>
`;

test('updates artwork materials after textures load asynchronously', async ({ page }) => {
	let requestedTextures = 0;

	await page.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\//, async (route) => {
		requestedTextures += 1;
		await new Promise((resolve) => setTimeout(resolve, 200));
		await route.fulfill({ body: testTexture, contentType: 'image/svg+xml' });
	});

	await page.goto('/room?author=Cimabue&artist=Q15790');
	await expect(page.getByRole('heading', { name: 'Cimabue' })).toBeVisible();
	await expect.poll(() => requestedTextures).toBeGreaterThan(0);

	const roomCanvas = page.locator('[data-room-canvas] canvas');
	await expect(roomCanvas).toBeVisible();

	await expect
		.poll(
			async () => {
				const screenshot = await roomCanvas.screenshot();

				return page.evaluate(async (base64Screenshot) => {
					const image = new Image();
					image.src = `data:image/png;base64,${base64Screenshot}`;
					await image.decode();

					const analysisCanvas = document.createElement('canvas');
					analysisCanvas.width = image.width;
					analysisCanvas.height = image.height;
					const context = analysisCanvas.getContext('2d');
					if (!context) return 0;

					context.drawImage(image, 0, 0);
					const pixels = context.getImageData(0, 0, image.width, image.height).data;
					let texturePixelCount = 0;

					for (let index = 0; index < pixels.length; index += 4) {
						const red = pixels[index];
						const green = pixels[index + 1];
						const blue = pixels[index + 2];
						const isMagenta = red > 180 && green < 100 && blue > 180;
						const isCyan = red < 100 && green > 180 && blue > 180;

						if (isMagenta || isCyan) texturePixelCount += 1;
					}

					return texturePixelCount;
				}, screenshot.toString('base64'));
			},
			{ timeout: 10_000 }
		)
		.toBeGreaterThan(500);
});
