# Physics Lab

**Muneeb Zafar** · [Download the collection](https://github.com/MuneebZ/physics-lab/archive/refs/heads/main.zip)

A collection of some of my favourite work and material from my time studying Physics at King’s College London.

I can put a cloud of particles back into its original arrangement by reversing every velocity. Let each particle miss that single turn by up to one degree and the reconstruction starts to fray. How close would you have to get to recover the past?

Each of these 19 experiments begins with a prediction you can test. The same file contains the numerical model, an interactive plot, five levels of explanation and the references. The calculations run locally with no third-party packages.

## Run it

With Node.js 24 or later, unpack the ZIP and run these commands in the project directory.

```sh
node --test test/*.test.mjs
node serve.mjs
```

Open [the local viewer](http://127.0.0.1:4319/). Choose an experiment and adjust a slider. Animations start paused. Press Play to run one, or drag Playback where available. Ctrl+C stops the local server.

You can also run a model on its own. Try this from the project directory.

```sh
node --input-type=module -e "import {echo} from './models/time-reversal.mjs'; for(const error of [0,1,5]) console.log(error, echo(10,error,4).miss)"
```

The first column is the maximum angular error in degrees. The second is the root mean square distance from each particle’s starting point, in units of the wall radius. The first row should be within round-off of zero. Each model’s opening comment includes a command you can run from inside `models/`.

## Three experiments to try first

1. **[Time reversal](models/time-reversal.mjs)**. Drag playback to the end. Change the angle while keeping the flight time fixed. Compare the shape of the orange patch with the displacement of individual particles.
2. **[Quantum Monte Carlo](models/quantum-monte-carlo.mjs)**. Hold the imaginary-time grid at four slices and increase the number of paths. Then refine the grid. Which change reduces statistical uncertainty, and which moves the target?
3. **[Numerical regularisation](models/regularisation.mjs)**. Recover an initial heat profile from noisy data. The reconstruction that fits the sensors most closely can give a poor estimate of what was there before diffusion.

## Explore the models

| Source | Question |
| --- | --- |
| [Time reversal](models/time-reversal.mjs) | Does a one-degree error destroy a return? |
| [Langevin motion](models/langevin.mjs) | Can motion persist at a steady cloud width? |
| [Probability landscapes](models/probability.mjs) | When do two peaks merge? |
| [Phase separation](models/phase-separation.mjs) | How can domains grow at fixed composition? |
| [Phase space](models/phase-space.mjs) | Can an orbit pass through the saddle? |
| [Oscillator bath](models/oscillator-bath.mjs) | Where did the central oscillator’s energy go? |
| [Maxwell’s demon](models/maxwells-demon.mjs) | How much does an imperfect measurement help? |
| [Aggregation](models/aggregation.mjs) | Which part of a growing cluster is easiest to reach? |
| [Stochastic heat](models/stochastic-heat.mjs) | What changes as finer spatial modes enter? |
| [Green’s functions](models/greens-functions.mjs) | When can two spectral lines pass for one? |
| [Matsubara Green’s functions](models/matsubara.mjs) | Why do smooth waves overshoot a fermionic jump? |
| [Quantum Monte Carlo](models/quantum-monte-carlo.mjs) | Can precise sampling hide time-slice bias? |
| [The Ising defect](models/ising-defect.mjs) | What can one altered seam tell us? |
| [Critical exponents](models/critical-exponents.mjs) | Which exponent survives a change of bond strength? |
| [Fredholm equations](models/fredholm.mjs) | How can a large change in weights nearly disappear? |
| [Numerical regularisation](models/regularisation.mjs) | Which details survive a noisy inversion? |
| [After the flash](models/fluorescence.mjs) | What can photon arrival times reveal? |
| [Affleck-Dine baryogenesis](models/affleck-dine.mjs) | How does a rotating field carry charge? |
| [Leptogenesis](models/leptogenesis.mjs) | Can the processes that create an asymmetry erase it too? |

## Numerical checks

The [test suite](test/) compares models with analytic solutions, conserved quantities and reproducible numerical cases. For example, the oscillator has an independent finite-grid trace, the periodic mixture conserves its mean and the inverse models can be checked against Fourier coefficients. The random seed stays fixed where a comparison needs the same noise. The suite also draws every plot at both ends of every slider.

These are teaching models. The harmonic oscillator uses direct Gaussian sampling. The Ising critical curve uses an exact equilibrium solution. The fixed-feature integral model isolates a linear inverse problem. Its conclusions do not extend automatically to training a whole transformer. Each experiment states the assumptions needed to interpret its plots.

## Layout

- [models/](models/) contains portable ES modules. Import the named calculation functions for numerical work or use the `lab` export to build a plot.
- [catalogue.mjs](catalogue.mjs) lists the viewer’s experiments. A URL fragment selects a model, for example [the local Monte Carlo experiment](http://127.0.0.1:4319/#quantum-monte-carlo).
- [viewer.mjs](viewer.mjs) handles display, playback and controls. [serve.mjs](serve.mjs) serves a fixed list of local files on loopback.
- [Decisions and checks](docs/notes.md) records the design choices and remaining limits.

## Licence

[MIT](LICENSE). Use it, change it and share it. Keep the copyright notice.
