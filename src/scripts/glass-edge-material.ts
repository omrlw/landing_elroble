export const glassHighlightFlow = `
  float glassTrail(float path, float phase) {
    float distance = fract(phase - path);
    return smoothstep(0.0, 0.075, distance) * (1.0 - smoothstep(0.075, 0.43, distance));
  }

  float glassGlint(float path, float phase) {
    return glassTrail(path, phase) + 0.28 * glassTrail(path, phase + 0.5);
  }
`;

// A diffuse window and its soft reflection form the local light field for both renderers.
export const glassOptics = `
  float glassEnvironment(vec2 point, vec2 lamp) {
    float ray = dot(point, vec2(0.61, 0.79)) - (0.73 + lamp.x * 0.25 - lamp.y * 0.19);
    float window = 1.0 - smoothstep(0.02, 0.44, abs(ray));
    float bounce = 1.0 - smoothstep(0.015, 0.21, abs(ray + 0.31));
    return window * 0.73 + bounce * 0.27;
  }

  vec4 shadeGlass(vec3 light, vec2 position, vec2 normal, vec2 lamp, vec3 rimTint, vec3 lightTint, float depth) {
    float offset = light.x;
    float glint = light.z;
    vec2 axis = normalize(normal);
    float curvature = clamp((offset + 0.31) * 1.55, -0.89, 0.89);
    vec3 lensNormal = vec3(axis * curvature, sqrt(1.0 - curvature * curvature));
    vec3 ray = refract(normalize(vec3(lamp * 0.26, -1.0)), lensNormal, 0.685);
    vec2 bent = position + ray.xy * (0.19 + glint * 0.09) * depth;
    float transmitted = glassEnvironment(bent, lamp);
    float focused = max(0.0, transmitted - glassEnvironment(position, lamp));

    float grazing = 1.0 - lensNormal.z;
    float fresnel = 0.04 + 0.96 * grazing * grazing * grazing;
    float edge = 1.0 - smoothstep(0.013, 0.088, abs(offset - dot(lamp, axis) * 0.04));
    float inner = 1.0 - smoothstep(0.022, 0.125, abs(offset + 0.45 + dot(ray.xy, axis) * 0.29));
    float width = smoothstep(-1.0, -0.64, offset) * (1.0 - smoothstep(-0.14, 0.29, offset));
    float reflection = edge * (0.43 + glint * 0.39 + transmitted * 0.11 + fresnel);
    reflection += inner * (0.05 + glint * 0.27) * (0.27 + transmitted * 0.73);
    float rim = min(0.94, reflection * light.y);
    float transmission = width * (0.032 + transmitted * 0.065 + focused * 0.74) * light.y * depth * (1.0 - rim);
    vec3 transmittedTint = mix(lightTint, rimTint, transmitted * 0.34);
    return vec4(rimTint * rim + transmittedTint * transmission, rim + transmission);
  }
`;

export function setGlassColor(gl: WebGLRenderingContext, uniform: WebGLUniformLocation | null, color: string) {
  const hex = color.trim().slice(1);
  const tint = Number.parseInt(hex.length === 3 ? hex.replace(/./g, (digit) => digit + digit) : hex, 16);
  gl.uniform3f(uniform, ((tint >> 16) & 255) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255);
}
