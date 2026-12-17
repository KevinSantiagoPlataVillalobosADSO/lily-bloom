import { Pass } from 'postprocessing';
import {
  Color,
  DepthTexture,
  HalfFloatType,
  NearestFilter,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  WebGLRenderTarget,
} from 'three';
import vertexShader from '../shaders/ascii.vert?raw';
import asciiFragment from '../shaders/ascii.frag?raw';
import cellsFragment from '../shaders/cells.frag?raw';
import skyPars from '../shaders/sky.glsl?raw';
import { FIREFLY_COUNT, RIPPLE_COUNT, RIPPLE_SPEED } from '../interaction/touchField';
import { GLYPHS, createGlyphAtlas } from './glyphAtlas';

const CELL_ASPECT = 0.68; // ancho/alto: interlineado algo más cerrado que el de un texto

/**
 * Pase de postprocesado que convierte la escena 3D en caracteres:
 *
 *   escena 3D ──► tScene (columnas × SUB_X, filas × SUB_Y)
 *             ──► tCells (columnas × filas: luminosidad por celda)
 *             ──► salida (glifos del atlas a resolución completa)
 *
 * La escena se dibuja a muy baja resolución: solo las muestras que cada
 * celda necesita. El coste depende de la densidad, no del tamaño de pantalla.
 */
export class AsciiPass extends Pass {
  constructor(scene, camera, field, { viewMesh = false } = {}) {
    super('AsciiPass');
    this.scene3D = scene;
    this.camera3D = camera;
    this.viewMesh = viewMesh;

    this.cellHeight = 10;
    this.samples = [4, 6];
    this.resolution = new Vector2(1, 1);
    this.grid = new Vector2(1, 1);
    this.atlas = null;
    this.atlasKey = '';

    this.sceneTarget = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthTexture: new DepthTexture(1, 1, UnsignedIntType),
    });
    this.cellTarget = new WebGLRenderTarget(1, 1, {
      type: HalfFloatType,
      minFilter: NearestFilter,
      magFilter: NearestFilter,
      depthBuffer: false,
    });

    const common = { vertexShader, depthTest: false, depthWrite: false, toneMapped: false };
    this.cellMaterial = new ShaderMaterial({
      ...common,
      name: 'AsciiCells',
      fragmentShader: skyPars + cellsFragment,
      defines: {
        SUB_X: 4,
        SUB_Y: 6,
        RIPPLES: RIPPLE_COUNT,
        FIREFLIES: FIREFLY_COUNT,
        RIPPLE_SPEED: RIPPLE_SPEED.toFixed(3),
      },
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tDepth: { value: this.sceneTarget.depthTexture },
        uGrid: { value: this.grid },
        uNear: { value: camera.near },
        uFar: { value: camera.far },
        uExposure: { value: 1.2 },
        uGamma: { value: 0.72 },
        uGain: { value: 1.0 },
        uDepthCue: { value: 0.5 },
        uDetail: { value: 0.55 },
        uShadowTint: { value: new Color('#8494ad') },
        uLightTint: { value: new Color('#ffffff') },
        uAspect: { value: 1 },
        uTime: { value: 0 },
        uDawn: { value: 0 },
        // Referencias vivas: touchField las actualiza en cada fotograma.
        uFlower: { value: field.flower },
        uTouch: { value: field.touch },
        uRipples: { value: field.ripples },
        uFireflies: { value: field.fireflies },
      },
    });
    this.asciiMaterial = new ShaderMaterial({
      ...common,
      name: 'AsciiGlyphs',
      fragmentShader: asciiFragment,
      defines: viewMesh ? { VIEW_MESH: 1 } : {},
      uniforms: {
        tCells: { value: this.cellTarget.texture },
        tScene: { value: this.sceneTarget.texture },
        tAtlas: { value: null },
        uCell: { value: new Vector2(6, 10) },
        uOffset: { value: new Vector2() },
        uGlyphs: { value: GLYPHS.length },
        uTime: { value: 0 },
        uShimmer: { value: 0.03 },
        uVeil: { value: 0 },
        uDawn: { value: 0 },
        uResolution: { value: this.resolution },
        uNight: { value: new Color('#04060e') },
        uHorizon: { value: new Color('#6b3036') },
      },
    });
    this.fullscreenMaterial = this.asciiMaterial;
  }

  /**
   * @param {number} cellHeight alto de celda en píxeles físicos
   * @param {[number, number]} samples muestras de la escena por celda
   */
  configure(cellHeight, samples) {
    this.cellHeight = Math.round(cellHeight);
    this.samples = samples;
    this.updateGrid();
  }

  setSize(width, height) {
    this.resolution.set(width, height);
    this.updateGrid();
  }

  updateGrid() {
    const { x: width, y: height } = this.resolution;
    if (width < 2 || height < 2) return;

    if (this.viewMesh) {
      this.sceneTarget.setSize(width, height);
      return;
    }

    const { cellHeight } = this;
    const cellWidth = Math.max(4, Math.round(cellHeight * CELL_ASPECT));
    const columns = Math.ceil(width / cellWidth);
    const rows = Math.ceil(height / cellHeight);
    const [sx, sy] = this.samples;

    this.grid.set(columns, rows);
    this.cellMaterial.uniforms.uAspect.value = width / height;
    this.cellTarget.setSize(columns, rows);
    this.sceneTarget.setSize(columns * sx, rows * sy);

    const { defines } = this.cellMaterial;
    if (defines.SUB_X !== sx || defines.SUB_Y !== sy) {
      Object.assign(defines, { SUB_X: sx, SUB_Y: sy });
      this.cellMaterial.needsUpdate = true;
    }

    const uniforms = this.asciiMaterial.uniforms;
    uniforms.uCell.value.set(cellWidth, cellHeight);
    uniforms.uOffset.value.set(
      Math.floor((columns * cellWidth - width) / 2),
      Math.floor((rows * cellHeight - height) / 2),
    );

    const key = `${cellWidth}x${cellHeight}`;
    if (key !== this.atlasKey) {
      this.atlas?.dispose();
      this.atlas = createGlyphAtlas(cellWidth, cellHeight);
      this.atlasKey = key;
      uniforms.tAtlas.value = this.atlas;
    }
  }

  render(renderer, inputBuffer, outputBuffer) {
    renderer.setRenderTarget(this.sceneTarget);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(this.scene3D, this.camera3D);

    if (!this.viewMesh) {
      this.fullscreenMaterial = this.cellMaterial;
      renderer.setRenderTarget(this.cellTarget);
      renderer.render(this.scene, this.camera);
    }

    this.fullscreenMaterial = this.asciiMaterial;
    renderer.setRenderTarget(this.renderToScreen ? null : outputBuffer);
    renderer.render(this.scene, this.camera);
  }

  dispose() {
    super.dispose();
    this.sceneTarget.depthTexture?.dispose();
    this.sceneTarget.dispose();
    this.cellTarget.dispose();
    this.cellMaterial.dispose();
    this.asciiMaterial.dispose();
    this.atlas?.dispose();
  }
}
