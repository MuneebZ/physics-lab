# What the models assume

## 22 December 2026 · Muneeb Zafar · First collection

The files in `models/` share a convention. Each exposes calculation functions and a `lab` object. The plot receives elapsed playback time in seconds. Each model defines its own relationship between that clock and the physical or numerical variable. Parameters, units, boundary conditions and references are in the model itself.

I chose small, inspectable examples so a reader can repeat a calculation, change a line and see what breaks. Deterministic seeds let you replay a comparison. To measure uncertainty across independent runs, vary the seed where available and report the number of runs.

| Question | Check that can catch an error | Limit |
| --- | --- | --- |
| Does a reversal retrace the path? | Compare each particle to its own starting point and check angular momentum between reversals. | A circular billiard is integrable. |
| Is the demon sorting with new information? | Key each gate decision by particle and encounter, then skip frames and compare outcomes. | This model tracks decisions and kinetic energy. It has no physical memory reset. |
| Is a mixture separating? | Check the conserved mean and the discrete free energy at multiple times. | Grid and time-step errors move individual interfaces. |
| Are the two thermal branches consistent? | Verify the unit jump, the sign change under a shift by β and the complex coefficients by quadrature. | The Matsubara example has a single free fermionic level. |
| Do more paths cure a coarse grid? | Check the finite-slice trace independently and compare with the continuum limit. | Direct independent Gaussian samples rely on the quadratic action. |
| Can the initial temperature be recovered? | Check the filter gains and the data residual separately from the reconstruction error. | The example has 25 sensors and a fixed band limit. |

The pre-release review found two issues worth preserving in tests. The gate initially reused random draws for different events. The two-cloud model rounded the merger time so much that the label could contradict the plot. Both have been corrected.

## 23 December 2026 · Corrections

No equation or numerical result changed. You can now drag the oscillator bath back to the kick and watch the energy leave the centre. Time reversal draws its wall. The critical exponent reading responds to the trial exponent and the Affleck-Dine graph has a scale. Sentences that promised something the plot didn’t show, and source titles that had been paraphrased, now match. Phase separation keeps a copy of its field every 100 steps, so stepping back no longer starts the calculation again. Tests now cover the merger label, the local server and what each plot draws at both ends of its sliders.

## Limits

The collection is intended for teaching. Automated checks and independent software reviews do not establish experimental validity or substitute for academic peer review. No research data or observational images are included.
