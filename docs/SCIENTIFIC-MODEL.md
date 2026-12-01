# Scientific model

## Conventions

Angles are unwrapped in radians. Viewed from the drive side (+Z), clockwise input is positive. The 3D rotation about +Z uses the opposite sign. Foundation readouts show speed and torque magnitudes. Telemetry uses signed rotation and speed. Torque is a quasi-static transmitted magnitude in N·m. RPM converts to radians per second by multiplying by 2π/60.

The learner controls steady or quasi-static conditions. Power is calculated from the actual simulated speed. At rest, torque can be prescribed while mechanical power is zero. A one-turn operation caps the timestep at the remaining angle. A 15° step advances simulated time according to the set cadence. Pointer motion uses actual event intervals and stops on release. Timing gaps larger than 250 ms are limited to avoid catch-up jumps. Hidden tabs pause. Playback rate scales simulated time. No flywheel inertia or independent acceleration is imposed.

## External gears and trains

The reduction convention is i = Nout / Nin for a pair. Signed output speed factor k = −Nin / Nout. For an idler train A–B–D, k = NA / ND. For compound A–B and C–D, B and C share one rigid shaft and k = (NA/NB)(NC/ND). For a train the overall reduction is 1 / |k|. Efficiency is prescribed for the complete transmission.

Pitch radius r = mN/2, common module m = 7.5 mm, pressure angle α = 20°. Centre separation is the sum of the adjacent pitch radii. The involute working flanks use a 1-module addendum and 1.25-module dedendum. The clearance region uses simplified radial flanks. These profiles support engagement teaching. They omit manufactured fillet, backlash, elastic contact, wear and tooth-strength calculations.

Tooth centres start on local +X. For a left gear with phase φ and tooth count A, a right gear with B teeth is keyed at π − (π + Aφ)/B. This places the initial facing tooth and gap half a pitch apart. Subsequent angles use the fixed tooth-count constraint, including reversal. Gear changes rebuild the keyed assembly at rest and begin a new count segment.

An ideal pair has equal-magnitude pitch-line tangential interaction components. Input torque divided by the input pitch radius gives Ft. The full involute normal contact force is Ft/cos α under the ideal contact model. A different pitch radius changes torque for that tangential component. The colored contact arrows illustrate the paired tangential components. Their lengths show direction, not calibrated force magnitude.

## Bicycle

G = Nfront / Nrear. In forward engaged operation, wheel RPM = cadence × G and wheel torque = η × crank torque / G. An uncrossed chain preserves the rotation direction. C = 2.10 m, R = C/(2π), crank length L = 0.170 m. Theoretical road speed in km/h is C × wheel RPM × 0.06. Tangential equivalent pedal force is τcrank/L. Wheel tractive force is τwheel/R under adequate grip and no slip. For an arbitrary real pedal force, torque magnitude is FL sin φ, where φ is the angle between crank radius and force. The exhibit uses a perpendicular equivalent force.

Each link pitch p = 12.7 mm. Sprocket pitch-circle radius is p/[2 sin(π/N)]. Rendered sprockets have tooth-specific roller clearances and discrete teeth. These are visual roller-sprocket profiles. The chain uses 120 links, a fixed 1.524 m pitch length, six separate cassette planes, and a rigid 140 mm guide/tension cage. A bisection solver fits cage angle for each indexed selection. Contact arcs use the mean travel radius Np/(2π) for the chain-distance parameter and the regular polygon radius for drawn pin positions. The opposing straight spans and all wrap segments use one closed distance coordinate.

One crank revolution advances the chain Nfront × p. The mean speed is pNfront × cadence/60. Pins, rollers, and alternating plate pairs are instanced. Link order is preserved. Straight-to-wrap transitions introduce a small chord-length approximation. The model omits polygonal speed ripple, chain elasticity, backlash, friction-by-link modeling, dynamic gear shifting and continuous freewheel dynamics. During inspection the model freezes and components separate axially. The real freewheel overruns during coasting. The driven exhibit only maps positive crank motion to forward wheel motion.

## Energy, torque and power

For signed speed factor k, |τout| = η|τin|/|k|. Input P = |τω| and useful output P = ηPin. The remainder is modeled dissipation. Ideal torque magnitude times angular displacement magnitude is conserved. The integrator accumulates input energy supplied as τin |Δθin| and useful delivered energy as τout |Δθout|. Reverse driving continues to accumulate positive supplied energy. Algebraic net work over a forward-and-reverse cycle would describe a different experiment. New tooth assemblies start fresh work and revolution counters. The graph marks that discontinuity and preserves recent simulated time. Up to 600 samples are retained.

Overall tangential pedal-to-ground force ratio is ηL/(GR). It includes both crank length and wheel radius. It differs from the shaft torque ratio η/G.

## Paired experiments

Each comparison fixes one of cadence, crank torque, target road speed or required wheel torque. One kinematic condition determines both shaft speeds; one torque condition determines both torques. Supplying the complementary independent condition determines input and output power. A torque-only experiment is stationary and supplies no speed or power observations. The bicycles share circumference, crank length and efficiency. Their teeth can be changed independently.

## Steady climb

A positive percentage gradient h corresponds to β = atan(h/100). Mass M includes rider and bicycle. Gravity g = 9.81 m/s². F = Mg sin β + Crr Mg cos β. When enabled, Crr = 0.005. Air drag is omitted. Steady no-slip wheel torque is FR. Required crank torque is GFR/η; equivalent pedal force is GFR/(ηL).

At target speed v in m/s, wheel RPM = 60v/C and cadence = wheel RPM/G. Useful power is Fv, independent of the selected gearing. A lower ratio reduces crank torque and requires higher cadence. The same elevation gain Δh increases potential energy by MgΔh. The laboratory makes no physiological, tire-slip, fatigue or calorie predictions.

## Independent reference values

| Experiment | Expected outcome |
| --- | --- |
| 20 → 20 at 60 RPM, 4 N·m | −60 RPM, 4 N·m |
| 20 → 40 at 60 RPM, 4 N·m | −30 RPM, 8 N·m; both powers 25.1327 W |
| 40 → 20 at 60 RPM, 4 N·m | −120 RPM, 2 N·m |
| 20 → idler → 60 | +1/3 output revolutions per input revolution |
| 20 → 40, coaxial 20 → 60 | +1/6 output revolutions per input revolution |
| 32/32 at 90 RPM, 24 N·m | 90 wheel RPM, 11.34 km/h, 24 N·m |
| 32/16 at the same input | 180 wheel RPM, 22.68 km/h, 12 N·m |
| Same 32/16, η = 0.90 | 10.8 N·m, 203.5752 W useful; wheel speed is still 180 RPM |
| One ideal crank turn at 24 N·m | 150.7964 J input and useful output |
