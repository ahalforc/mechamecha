/** Mistakes with effects and shaders that do not stop the app. The editor shows them and the tests fail on them. */
export const renderProblems: string[] = [];

export function report(text: string) {
  if (renderProblems.includes(text)) return;
  renderProblems.push(text);
  console.error(text);
}

/** Puts a shader error into words: what is wrong, and the line it is on. */
export function reportShader(gl: WebGLRenderingContext, program: WebGLProgram, vertex: WebGLShader, fragment: WebGLShader) {
  for (const shader of [vertex, fragment]) {
    const log = gl.getShaderInfoLog(shader) ?? '', hit = /ERROR: \d+:(\d+): *(.*)/.exec(log);
    if (hit) return report(`Shader error: ${hit[2]} in the line: ${(gl.getShaderSource(shader) ?? '').split('\n')[Number(hit[1]) - 1]?.trim().slice(0, 160)}`);
  }
  report(`Shader error: ${gl.getProgramInfoLog(program) ?? 'unknown'}`);
}
