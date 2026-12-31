import {getPixelRatio} from '../global/dom';

class Particle {
  constructor({x, y, radius, color}) {
    this.radius = radius;
    this.x = x;
    this.y = y;
    this.color = color;

    this.decay = 0.01;
    this.life = 1;
  }

  step() {
    this.life -= this.decay;
  }

  isAlive() {
    return this.life >= 0;
  }

  draw(canvas) {
    const ctx = canvas?.getContext?.('2d');
    if (!ctx) {
      return;
    }
    ctx.fillStyle = `rgba(${this.color.r}, ${this.color.g}, ${this.color.b}, ${this.life >= 0
      ? this.life
      : 0})`;

    ctx.beginPath();
    ctx.arc(this.x + this.radius, this.y + this.radius, this.radius, 0, Math.PI * 2);
    ctx.fill();
  }
}

function deterministic() {
  return 0.5;
}

/**
 * The animated canvas of Loader: appends a canvas and a text node to `containerNode`.
 */
export default class LoaderCore {
  static defaultProps = {
    size: 64,
    stop: false,
    deterministic: false,
    colors: [
      {r: 215, g: 60, b: 234}, // #D73CEA
      {r: 145, g: 53, b: 224}, // #9135E0
      {r: 88, g: 72, b: 224}, // #5848F4
      {r: 37, g: 183, b: 255}, // #25B7FF
      {r: 89, g: 189, b: 0}, // #59BD00
      {r: 251, g: 172, b: 2}, // #FBAC02
      {r: 227, g: 37, b: 129}, // #E32581
    ],
  };

  constructor(containerNode, props) {
    this.props = {...LoaderCore.defaultProps, ...props};
    this.onFrame = this.loop.bind(this);
    this.canvas = document.createElement('canvas');
    this.canvas.classList.add('canvas');
    this.canvas.part.add('canvas');

    this.textNode = document.createElement('div');
    this.textNode.classList.add('text');

    this.textNode.textContent = this.props.message || '';

    containerNode.appendChild(this.canvas);
    containerNode.appendChild(this.textNode);

    const pixelRatio = LoaderCore.getPixelRatio();
    const canvasSize = this.props.size * pixelRatio;

    this.canvas.width = canvasSize;
    this.canvas.height = canvasSize;

    // Fixate canvas physical size to avoid real size scaling
    this.canvas.style.width = `${this.props.size}px`;
    this.canvas.style.height = `${this.props.size}px`;

    this.ctx = this.canvas.getContext('2d');

    this.ctx?.scale(pixelRatio, pixelRatio);

    this.height = this.props.size;
    this.width = this.props.size;

    this.particles = [];

    // Configuration
    this.baseSpeed = 1.0;
    this.colorIndex = 0;
    this.maxRadius = 10;
    this.minRadius = 6;
    this.colorChangeTick = 40;

    // State
    this.x = 0;
    this.y = 0;
    this.radius = 8;
    this.hSpeed = 1.5;
    this.vSpeed = 0.5;
    this.radiusSpeed = 0.05;
    this.tick = 0;

    this.prepareInitialState(100);

    this.isRunning = !this.props.stop;

    if (this.isRunning) {
      this.startAnimation();
    } else {
      this.draw();
    }
  }

  static calculateGradient(startColor, stopColor, position) {
    return {
      r: startColor.r + Math.round((stopColor.r - startColor.r) * position),
      g: startColor.g + Math.round((stopColor.g - startColor.g) * position),
      b: startColor.b + Math.round((stopColor.b - startColor.b) * position),
    };
  }

  static getPixelRatio() {
    return getPixelRatio();
  }

  prepareInitialState(ticks) {
    for (let index = 0; index < ticks; index++) {
      this.step();
    }
  }

  // One object parameter instead of four: max-params allows 3.
  handleLimits({coord, radius, speed, limit}) {
    const randomFunc = this.props.deterministic
      ? deterministic
      : Math.random;
    const randomizedSpeedChange = randomFunc() - this.baseSpeed / 2;

    if (coord + radius * 2 + this.baseSpeed >= limit) {
      return -(this.baseSpeed + randomizedSpeedChange);
    }
    if (coord <= this.baseSpeed) {
      return this.baseSpeed + randomizedSpeedChange;
    }
    return speed;
  }

  calculateNextCoordinates() {
    this.x += this.hSpeed;
    this.y += this.vSpeed;

    this.hSpeed = this.handleLimits({coord: this.x, radius: this.radius, speed: this.hSpeed, limit: this.width});
    this.vSpeed = this.handleLimits({coord: this.y, radius: this.radius, speed: this.vSpeed, limit: this.height});
  }

  calculateNextRadius() {
    this.radius += this.radiusSpeed;

    if (this.radius > this.maxRadius || this.radius < this.minRadius) {
      this.radiusSpeed = -this.radiusSpeed;
    }
  }

  getNextColor() {
    const {colors} = this.props;

    const currentColor = colors[this.colorIndex];
    const nextColor = colors[this.colorIndex + 1] || colors[0];
    if (!currentColor || !nextColor) {
      throw new Error('LoaderCore: no colors');
    }

    return LoaderCore.calculateGradient(currentColor, nextColor, this.tick / this.colorChangeTick);
  }

  nextTick() {
    this.tick++;

    if (this.tick > this.colorChangeTick) {
      this.tick = 0;
      this.colorIndex++;
      if (this.colorIndex > this.props.colors.length - 1) {
        this.colorIndex = 0;
      }
    }
  }

  step() {
    this.nextTick();
    this.calculateNextCoordinates();
    this.calculateNextRadius();
    for (const particle of this.particles) {
      particle.step();
    }

    this.particles.push(
      new Particle({
        x: this.x,
        y: this.y,
        radius: this.radius,
        color: this.getNextColor(),
      }),
    );
  }

  removeDeadParticles() {
    this.particles = this.particles.filter(it => it.isAlive());
  }

  draw() {
    const {ctx} = this;
    if (!ctx) {
      return;
    }
    ctx.clearRect(0, 0, this.width, this.height);
    this.removeDeadParticles();
    for (const particle of this.particles) {
      particle.draw(this.canvas);
    }
  }

  loop() {
    this.step();
    this.draw();
    if (this.isRunning) {
      window.requestAnimationFrame(this.onFrame);
    }
  }

  updateMessage(text) {
    this.textNode.textContent = text;
  }

  stopAnimation() {
    this.isRunning = false;
    this.canvas.classList.remove('animate');
  }

  startAnimation() {
    this.isRunning = true;
    this.canvas.classList.add('animate');
    this.loop();
  }

  destroy() {
    this.isRunning = false;
  }
}
