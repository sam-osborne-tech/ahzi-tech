(function() {
	const breakFrom = 1.2;
	const breakTo = 2.4;
	const lightZ = .62;
	const maxSpread = 1.7;
	const stagger = .6;
	function smooth(from, to, value) {
		const t = Math.min(Math.max((value - from) / (to - from), 0), 1);
		return t * t * (3 - 2 * t);
	}
	function createOutline() {
		let points = new Float32Array(3 * 1024);
		let size = 0;
		const keep = (x, y, starts) => {
			if (size === points.length) {
				const longer = new Float32Array(size * 2);
				longer.set(points);
				points = longer;
			}
			points[size] = x;
			points[size + 1] = y;
			points[size + 2] = starts;
			size += 3;
		};
		return {
			drawWith: (pen) => {
				for (let at = 0; at < size; at += 3) if (points[at + 2] === 1) pen.moveTo(points[at], points[at + 1]);
				else pen.lineTo(points[at], points[at + 1]);
				size = 0;
			},
			lineTo: (x, y) => keep(x, y, 0),
			moveTo: (x, y) => keep(x, y, 1)
		};
	}
	function createBuffers(width, sample) {
		const count = Math.ceil(width / sample) + 2;
		return {
			above: new Float32Array(count),
			bright: new Float32Array(count),
			half: new Float32Array(count),
			heights: new Float32Array(count),
			lights: createOutline(),
			lit: new Float32Array(count),
			middle: new Float32Array(count),
			sample,
			tone: new Float32Array(count).fill(1)
		};
	}
	function staged(progress, share) {
		return smooth(0, 1, progress * 1.6 - share * stagger);
	}
	function bend(height, { edge, lift }) {
		return edge === 0 ? height * lift : height * height * lift / (height + edge);
	}
	function brightness(slopeX, slopeY, { lightX, lightY }) {
		const facing = lightZ - slopeX * lightX - slopeY * lightY;
		const length = Math.sqrt((slopeX * slopeX + slopeY * slopeY + 1) * (lightX * lightX + lightY * lightY + lightZ * lightZ));
		return Math.min(Math.max(facing / length, 0), 1);
	}
	function inkShare(bright, { contrast, shade }) {
		const [least, most] = shade;
		return least + (most - least) * bright ** contrast;
	}
	function unbroken(leap, { sample }) {
		return 1 - smooth(sample * breakFrom, sample * breakTo, leap);
	}
	function cutWidth({ buffers, plate }, view, k, space) {
		const { above, heights, tone } = buffers;
		const height = heights[k];
		const ahead = heights[Math.min(k + 1, heights.length - 1)];
		const behind = heights[Math.max(k - 1, 0)];
		const slopeX = (ahead - behind) / (2 * plate.sample);
		const slopeY = (height - above[k]) / view.gap;
		const leap = Math.max(Math.abs(ahead - height), Math.abs(height - behind));
		const bright = brightness(slopeX, slopeY, view);
		const share = height === 0 ? plate.ground : inkShare(bright, plate) * tone[k];
		return Math.max(share * space, plate.hairline) * unbroken(leap, plate);
	}
	function printWidth(subject, view, k, space) {
		const { buffers, plate, taper } = subject;
		const { lit, middle, sample } = buffers;
		const width = space > 0 ? cutWidth(subject, view, k, space) : 0;
		return Math.max(width * taper(k * sample, middle[k]), lit[k] * plate.signal);
	}
	function shapeLine(subject, view, y) {
		const { buffers, plate, surface } = subject;
		const { above, bright, half, heights, lit, middle } = buffers;
		const presence = surface.presenceAt?.(y) ?? 1;
		half.fill(0);
		bright.fill(0);
		for (let k = 0; k < heights.length; k += 1) {
			if (heights[k] === 0 && plate.ground === 0) continue;
			const rise = bend(heights[k], plate);
			const space = Math.min(view.gap + bend(above[k], plate) - rise, view.gap * maxSpread);
			middle[k] = y - rise;
			const weight = printWidth(subject, view, k, space) * presence;
			if (weight < view.finest) continue;
			half[k] = weight / 2;
			bright[k] = half[k] * lit[k];
		}
	}
	function isFlat(middle, half, k) {
		return middle[k] === middle[k - 1] && middle[k] === middle[k + 1] && half[k] === half[k - 1] && half[k] === half[k + 1];
	}
	function addStretch(pen, { middle, sample }, half, from, to) {
		const counts = (k) => k === from || k === to || !isFlat(middle, half, k);
		pen.moveTo(from * sample, middle[from] - half[from]);
		for (let k = from + 1; k <= to; k += 1) if (counts(k)) pen.lineTo(k * sample, middle[k] - half[k]);
		for (let k = to; k >= from; k -= 1) if (counts(k)) pen.lineTo(k * sample, middle[k] + half[k]);
	}
	function addLine(pen, buffers, half, last) {
		let from = 0;
		while (from <= last) {
			let to = from;
			if (half[from] > 0) {
				while (to < last && half[to + 1] > 0) to += 1;
				addStretch(pen, buffers, half, from, to);
			}
			from = to + 1;
		}
	}
	function drawLine(pen, subject, view, y, share) {
		const { buffers, surface } = subject;
		const last = Math.round(buffers.middle.length * staged(view.cut, share)) - 1;
		surface.fillLine(y, buffers);
		shapeLine(subject, view, y);
		addLine(pen, buffers, buffers.half, last);
		addLine(buffers.lights, buffers, buffers.bright, last);
		buffers.above.set(buffers.heights);
	}
	function engrave(pen, subject, view) {
		const { buffers, plate, surface } = subject;
		const first = -Math.ceil(plate.overscan / view.gap) * view.gap;
		const rows = Math.ceil((view.height + plate.overscan - first) / view.gap) + 1;
		surface.prepare(view.time, view.touch);
		surface.fillLine(first - view.gap, buffers);
		buffers.above.set(buffers.heights);
		for (let row = 0; row < rows; row += 1) drawLine(pen, subject, view, first + row * view.gap, row / rows);
	}
	function drawEngraving(context, subject, view) {
		const { buffers, inks } = subject;
		context.clearRect(0, 0, view.width, view.height);
		context.beginPath();
		engrave(context, subject, view);
		context.fillStyle = inks.plain;
		context.fill();
		context.beginPath();
		buffers.lights.drawWith(context);
		context.fillStyle = inks.lit;
		context.fill();
	}
	const cell = 8;
	const margin = 12;
	const softness = 105;
	function distanceTo({ bottom, left, right, top }, x, y) {
		return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - y, 0, y - bottom));
	}
	function createClearing(width, height, boxes) {
		if (boxes.length === 0) return () => 1;
		const columns = Math.ceil(width / cell) + 1;
		const rows = Math.ceil(height / cell) + 1;
		const grid = new Float32Array(columns * rows);
		for (let index = 0; index < grid.length; index += 1) {
			const x = index % columns * cell;
			const y = Math.floor(index / columns) * cell;
			const nearest = Math.min(...boxes.map((box) => distanceTo(box, x, y)));
			grid[index] = smooth(margin, softness, nearest);
		}
		return (x, y) => {
			const column = Math.min(Math.round(x / cell), columns - 1);
			const row = Math.min(Math.max(Math.round(y / cell), 0), rows - 1);
			return grid[row * columns + column];
		};
	}
	const foldSteps = 1024;
	const foldProfile = Float32Array.from({ length: foldSteps }, (_, step) => Math.sin(Math.PI * step / foldSteps) ** .85);
	function foldAt(across) {
		return foldProfile[Math.floor((across - Math.floor(across)) * foldSteps)];
	}
	function hang({ drift, fold, height, sway }, y, { heights, sample }) {
		const down = y / height;
		const lean = .25 * Math.sin(down * 2.6 + .4 + sway) + .58 * down + drift;
		const depth = fold * .23 * (.55 + .6 * down);
		for (let k = 0; k < heights.length; k += 1) {
			const across = k * sample / fold;
			const swell = Math.sin(across * 1.25 - down * 1.7 + 1.3 + sway);
			heights[k] = depth * (1.1 * foldAt(across + lean) + .55 * swell);
		}
	}
	const createDrape = ({ height, width }) => {
		const curtain = {
			drift: 0,
			fold: Math.min(Math.max(width * .3, 200), 460),
			height,
			sway: 0
		};
		return {
			fillLine: (y, line) => hang(curtain, y, line),
			prepare: (time) => {
				curtain.drift = time * 2e-5;
				curtain.sway = time * 23e-5;
			}
		};
	};
	const clearance = 2.5;
	const cutDuration = 2200;
	const runFrom = 1500;
	const runTo = 4300;
	const settled = 4900;
	const crossings = 2;
	const bell = (distance, width) => Math.exp(-((distance / width) ** 2));
	function raise({ heights, lit }, k, offset, radius, light, joins = false) {
		if (offset >= radius + clearance) return;
		const height = offset < radius ? Math.sqrt(radius * radius - offset * offset) : 0;
		if (joins && height <= heights[k]) return;
		heights[k] = height;
		lit[k] = height > 0 ? light : 0;
	}
	function measureWeave(width, height) {
		const size = Math.min(width * 1.18, height);
		const tube = size * .026;
		const middle = width / 2 - Math.min(24, width * .03);
		const small = size * .052;
		const room = Math.min(middle, width - middle) - small - tube;
		return {
			close: size * .07,
			middle,
			room,
			size,
			small,
			tube
		};
	}
	function createWeave(width, height, tell, beside) {
		const { close, middle, room, size, small, tube } = measureWeave(width, height);
		const big = {
			r: size * .15,
			y: height - size * .15 - tube * 1.6
		};
		const starts = [height * .02 + small + tube * 1.4, height * .02 + small + tube * 1.4 + size * .07];
		const spread = Math.min(size * .2, Math.max(close, room - beside));
		let work = -1;
		let glowing = 0;
		tell({
			name: "maker",
			x: middle - spread - small - tube,
			y: starts[0]
		});
		tell({
			name: "checker",
			x: middle + spread + small + tube,
			y: starts[1]
		});
		tell({
			name: "you",
			x: middle + big.r + tube,
			y: big.y
		});
		const turnAt = (y) => {
			return smooth(starts[1] + small, big.y - big.r * .35, y) * Math.PI * crossings;
		};
		const reachAt = (y) => {
			const share = smooth(starts[1] + small, big.y - big.r * .2, y);
			return spread + (big.r - spread) * share - Math.sin(share * Math.PI) * size * .075;
		};
		const wayAt = (cable, y) => middle + (cable === 0 ? -1 : 1) * reachAt(y) * Math.cos(turnAt(y));
		const lightAt = (y) => work < 0 ? 0 : y > work ? bell(y - work, tube * 1.4) : Math.exp((y - work) / (tube * 7)) * (1 - glowing);
		function ring(line, x, y, r, thick, light, joins) {
			const from = Math.max(Math.ceil((x - r - thick * 2) / line.sample), 0);
			const to = Math.min(Math.floor((x + r + thick * 2) / line.sample), line.heights.length - 1);
			for (let k = from; k <= to; k += 1) raise(line, k, Math.abs(Math.hypot(k * line.sample - x, y) - r), thick, light, joins);
		}
		function cable(line, index, y, joins = false) {
			if (y < starts[index] + small || y > big.y) return;
			const x = wayAt(index, y);
			const slant = 1 / Math.hypot(1, wayAt(index, y + .5) - wayAt(index, y - .5));
			const reach = (tube + clearance) / slant;
			const from = Math.max(Math.ceil((x - reach) / line.sample), 0);
			const to = Math.min(Math.floor((x + reach) / line.sample), line.heights.length - 1);
			for (let k = from; k <= to; k += 1) raise(line, k, Math.abs(k * line.sample - x) * slant, tube, lightAt(y), joins);
		}
		return {
			blend: [height * .36, big.y - big.r * .7],
			fillLine: (y, line) => {
				line.heights.fill(0);
				line.lit.fill(0);
				const front = Math.sin(turnAt(y)) > 0 ? 1 : 0;
				cable(line, 1 - front, y);
				cable(line, front, y);
				starts.forEach((start, index) => {
					if (Math.abs(y - start) < small + tube * 2) ring(line, wayAt(index, start), y - start, small, tube * .86, lightAt(y), true);
				});
				if (Math.abs(y - big.y) < big.r + tube * 2) ring(line, middle, y - big.y, big.r, tube * 1.12, glowing, true);
			},
			prepare: (time) => {
				const share = (time - runFrom) / (runTo - runFrom);
				work = share <= 0 || share >= 1.25 ? -1 : (big.y + tube * 4) * Math.min(share, 1);
				glowing = smooth(.86, 1, share) * (1 - smooth(1, 1.2, share) * .62);
				if (time >= settled) glowing = .38;
			}
		};
	}
	const plans = {
		curtain: {
			gap: 8,
			make: (width, height) => createDrape({
				bounds: {
					bottom: height,
					left: 0,
					right: width,
					top: 0
				},
				gap: 8,
				height,
				stations: [],
				width
			}),
			plate: {
				contrast: 2.7,
				edge: 0,
				ground: 0,
				hairline: .3,
				lift: .8,
				overscan: 180,
				sample: 6,
				shade: [.04, .84],
				signal: 0
			},
			words: true
		},
		weave: {
			gap: 3,
			make: createWeave,
			plate: {
				contrast: 2.2,
				edge: 6,
				ground: 0,
				hairline: .25,
				lift: .4,
				overscan: 0,
				sample: 2,
				shade: [.06, .9],
				signal: 0
			},
			words: false
		}
	};
	function wordsOn(canvas) {
		const { left, top, width } = canvas.getBoundingClientRect();
		return [...document.querySelectorAll("[data-clears] > *")].map((element) => {
			const box = element.getBoundingClientRect();
			return {
				bottom: box.bottom - top,
				left: box.left - left < width * .08 ? -width : box.left - left,
				right: box.right - left,
				top: box.top - top
			};
		});
	}
	function start(canvas) {
		const context = canvas.getContext("2d");
		const host = canvas.closest("[data-engraved]");
		if (!context || !host) return;
		const plan = plans[canvas.dataset.engraving ?? ""];
		const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
		const view = {
			cut: 0,
			finest: .5,
			gap: plan.gap,
			height: 0,
			lightX: -.45,
			lightY: -.6,
			time: 0,
			touch: {
				force: 0,
				x: 0,
				y: 0
			},
			width: 0
		};
		const aim = {
			x: -.45,
			y: -.6
		};
		let subject = null;
		let frame = 0;
		let last = 0;
		const ink = (name) => getComputedStyle(canvas).getPropertyValue(name);
		const labels = [...host.querySelectorAll(".hero__picture .hero__label")].slice(0, 2);
		const besideRings = () => {
			if (plan.words) return 0;
			const { close, room } = measureWeave(view.width, view.height);
			const wide = (space) => Math.max(0, ...labels.map((label) => {
				const words = document.createRange();
				words.selectNodeContents(label);
				return words.getBoundingClientRect().width + parseFloat(getComputedStyle(label).fontSize) * space;
			}));
			for (const form of [
				"full",
				"short",
				"none"
			]) {
				host.dataset.labels = form;
				if (room - close >= wide(.3)) break;
			}
			return wide(1);
		};
		const draw = () => subject && drawEngraving(context, subject, view);
		const size = () => {
			const ratio = Math.min(window.devicePixelRatio || 1, 2);
			view.width = canvas.clientWidth;
			view.height = canvas.clientHeight;
			view.finest = .5 / ratio ** 2;
			canvas.width = Math.round(view.width * ratio);
			canvas.height = Math.round(view.height * ratio);
			context.setTransform(ratio, 0, 0, ratio, 0, 0);
			if (!view.width || !view.height) return void (subject = null);
			const surface = plan.make(view.width, view.height, ({ name, x, y }) => {
				host.style.setProperty(`--${name}-x`, `${x.toFixed(1)}px`);
				host.style.setProperty(`--${name}-y`, `${y.toFixed(1)}px`);
			}, besideRings());
			let plain = ink("--engraving");
			if (surface.blend) {
				plain = context.createLinearGradient(0, surface.blend[0], 0, surface.blend[1]);
				plain.addColorStop(0, ink("--engraving-free"));
				plain.addColorStop(1, ink("--engraving"));
			}
			subject = {
				buffers: createBuffers(view.width, plan.plate.sample),
				inks: {
					lit: ink("--engraving-lit"),
					plain
				},
				plate: plan.plate,
				surface,
				taper: createClearing(view.width, view.height, plan.words ? wordsOn(canvas) : [])
			};
		};
		const step = (now) => {
			const elapsed = last === 0 ? 0 : Math.min(now - last, 100);
			last = now;
			view.time = Math.min(view.time + elapsed, settled);
			view.cut = Math.min(view.cut + elapsed / cutDuration, 1);
			view.lightX += (aim.x - view.lightX) * .07;
			view.lightY += (aim.y - view.lightY) * .07;
			draw();
			const busy = view.time < settled || Math.hypot(aim.x - view.lightX, aim.y - view.lightY) > .004;
			frame = busy ? requestAnimationFrame(step) : 0;
			if (!busy) last = 0;
		};
		const wake = () => {
			if (frame === 0) frame = requestAnimationFrame(step);
		};
		size();
		const watcher = new ResizeObserver(() => {
			size();
			if (frame === 0) draw();
		});
		watcher.observe(canvas);
		if (!plan.words) labels.forEach((label) => watcher.observe(label));
		document.fonts.ready.then(() => {
			size();
			if (frame === 0) draw();
		});
		if (still) {
			view.cut = 1;
			view.time = settled;
			draw();
			return;
		}
		wake();
		host.addEventListener("pointermove", (event) => {
			if (event.pointerType !== "mouse") return;
			const box = canvas.getBoundingClientRect();
			aim.x = (event.clientX - box.left) / box.width * 1.6 - .8;
			aim.y = (event.clientY - box.top) / box.height * 1.6 - .8;
			wake();
		});
	}
	document.querySelectorAll("canvas[data-engraving]").forEach(start);
})();
