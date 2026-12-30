import fragment from "./panorama.frag?raw";

const vertex = `#version 300 es
out vec2 uv;
void main() {
    vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
    uv = vec2(p.x, 1.0 - p.y);
    gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

function compile(gl) {
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        console.warn("Profile animation unavailable", gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
    }
    return program;
}

export function createRenderer(canvas, image, scene, fallback) {
    const gl = canvas.getContext("webgl2", {
        antialias: false, depth: false, alpha: false, powerPreference: "low-power",
    });
    if (!gl || gl.isContextLost()) return null;

    const program = compile(gl);
    if (!program) return null;
    gl.useProgram(program);
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

    const { highlight, wind, lift, effect } = scene;
    const uniform = (name) => gl.getUniformLocation(program, name);
    const effects = ["arrow", "meteor", "ward", "storm", "cleave", "rays"];
    gl.uniform1i(uniform("effect"), effects.indexOf(effect));
    gl.uniform2f(uniform("drift"), wind, lift);
    gl.uniform3fv(uniform("lightColor"), highlight.slice(1).match(/../g).map((part) => parseInt(part, 16) / 255));
    const clock = uniform("time");
    let frame;
    let last = 0;
    let elapsed = 0;
    let interval = 0;

    function render() {
        gl.uniform1f(clock, elapsed / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // The WebP and canvas share one crop. Limit the backing buffer on high-DPI screens.
    function resize() {
        const { width, height } = image.getBoundingClientRect();
        const scale = Math.min(window.devicePixelRatio, 1.5, 1920 / width);
        canvas.width = Math.round(width * scale);
        canvas.height = Math.round(height * scale);
        gl.viewport(0, 0, canvas.width, canvas.height);
        interval = 1000 / (window.innerWidth <= 768 ? 30 : 60);
        render();
    }

    function draw(now) {
        frame = requestAnimationFrame(draw);
        if (now - last < interval - 1) return;
        elapsed += Math.min(now - last, 100);
        last = now;
        render();
    }

    function play() {
        last = performance.now();
        resize();
        observer.observe(image);
        frame = requestAnimationFrame(draw);
    }

    function pause() {
        cancelAnimationFrame(frame);
        observer.disconnect();
    }

    function dispose() {
        pause();
        canvas.removeEventListener("webglcontextlost", lost);
        gl.deleteTexture(texture);
        gl.useProgram(null);
        gl.deleteProgram(program);
    }

    function lost() {
        pause();
        fallback();
    }

    const observer = new ResizeObserver(resize);
    canvas.addEventListener("webglcontextlost", lost);
    return { play, pause, dispose };
}
