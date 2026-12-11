# PC Architect

Build a modern full-stack web application called PCForge.

The application is an interactive Custom PC Builder + Compatibility Checker + Performance & Hardware Analyzer.

The core idea is similar to modern PC configurators such as Fusion Gaming's PC configurator, but the application should provide a much more detailed live technical analysis of the selected build.

Reference the general workflow of Fusion Gaming's configurator:

User selects:
Processor → Motherboard/Chipset → RAM → GPU → Cooler → Storage → PSU → Cabinet

Then the system continuously calculates and displays:

Estimated system power

PSU sufficiency

PSU power headroom

Case/GPU clearance

Case/CPU cooler clearance

Motherboard connectivity

Wi-Fi version

Bluetooth version

USB ports

Display outputs

LAN speed

Audio

M.2 availability

SATA availability

RAM slot availability

PCIe slot availability

Estimated benchmarks

Estimated gaming FPS

Overall build score

Upgrade potential

Final PC configuration

The application should feel like a professional PC configuration platform, not a simple form.

1. MAIN USER FLOW

The user should be able to build a PC in this order:

CPU

Motherboard

RAM

GPU

CPU Cooler

Storage

PSU

Case

Additional Fans

The user can change any component at any time.

Every change must immediately update the build analysis.

2. PC BUILDER INTERFACE

Create a dedicated /builder page.

Desktop layout:

LEFT:
Component selection.

CENTER:
Selected component list + PC visual.

RIGHT:
Live Build Analyzer.

Component categories:

CPU

Motherboard

RAM

GPU

CPU Cooler

Storage

PSU

Case

Case Fans

Each selected component should display:

Product image

Brand

Model

Price

Important specifications

Remove/change button

3. COMPONENT DATABASE

Do NOT hard-code component information inside UI components.

Create structured component data/database.

Each component must contain technical specifications relevant to calculations.

CPU DATA

Store:

Brand

Model

Socket

Cores

Threads

Base clock

Boost clock

TDP

Maximum power estimate

Integrated graphics

RAM generation

Maximum RAM

PCIe generation

Benchmark scores

Price

Image

Important:

Use a configurable power_watts field for estimated CPU power.

GPU DATA

Store:

Brand

Model

VRAM

VRAM type

Length in mm

Width / slot thickness

Height

Recommended PSU

Typical power

Maximum board power

Power connectors

PCIe generation

HDMI version

DisplayPort version

Maximum resolution

Maximum refresh rate

Ray tracing support

DLSS / FSR / XeSS support

Frame generation support

Benchmark scores

Price

Image

The GPU physical dimensions are extremely important for case compatibility.

MOTHERBOARD DATA

Store:

Brand

Model

Socket

Chipset

Form factor

RAM type

Maximum RAM

Number of RAM slots

Maximum RAM frequency

PCIe x16 slots

PCIe x1/x4 slots

M.2 slots

SATA ports

Wi-Fi support

Wi-Fi version

Bluetooth support

Bluetooth version

Ethernet speed

USB 2.0 count

USB 3.x Type-A count

USB-C count

USB-C generation

HDMI

DisplayPort

Audio ports

Optical audio

BIOS Flashback

ARGB headers

RGB headers

Fan headers

Price

Image

Example:

Wi-Fi:
Wi-Fi 7

Bluetooth:
Bluetooth 5.4

USB:

4 × USB 3.2 Type-A
2 × USB 2.0
1 × USB-C

LAN:

2.5Gb Ethernet

RAM DATA

Store:

Brand

Model

DDR generation

Capacity

Module configuration

Frequency

CAS latency

Voltage

RGB

Price

Image

STORAGE DATA

Store:

Brand

Model

Type

Interface

PCIe generation

Capacity

Read speed

Write speed

M.2 / SATA

Price

Image

PSU DATA

Store:

Brand

Model

Wattage

Efficiency rating

80 Plus rating

ATX version

PCIe connectors

12VHPWR / 12V-2x6 support

CPU EPS connectors

SATA connectors

Price

Image

The PSU wattage must be used by the power analysis engine.

CASE DATA

Store:

Brand

Model

Supported motherboard form factors

Maximum GPU length

Maximum CPU cooler height

Maximum radiator sizes

Front radiator support

Top radiator support

Rear radiator support

Number of fan mounts

Included fans

Front USB ports

Front USB-C

Side panel type

Case dimensions

Price

Image

4. POWER CALCULATION ENGINE

This is one of the most important parts of the application.

Create a dedicated powerEngine.

Calculate estimated system power using:

CPU power
+
GPU power
+
Motherboard power
+
RAM power
+
Storage power
+
Cooling/fans
+
Other system overhead

Example:

CPU = 120W

GPU = 350W

Motherboard = 60W

RAM = 20W

Storage = 10W

Fans/Cooler = 30W

System overhead = 20W

Estimated System Power = 610W

Display this prominently.

5. PSU COMPATIBILITY

Compare:

PSU wattage

against:

Estimated system power

Calculate:

Power Headroom = PSU Wattage - Estimated System Power

Also calculate:

Headroom Percentage = Power Headroom / PSU Wattage × 100

Example:

System requirement:

610W

Selected PSU:

750W

Headroom:

140W

Headroom:

18.7%

6. PSU STATUS

Create three primary states.

RED — INSUFFICIENT

If:

PSU Wattage < Estimated System Power

Example:

Estimated system power: 610W

PSU: 450W

Display:

🔴 INSUFFICIENT POWER

"Your selected PSU cannot provide enough power for this configuration."

"Estimated requirement: 610W"

"PSU capacity: 450W"

"Power deficit: 160W"

YELLOW — LOW HEADROOM

If PSU is technically sufficient but headroom is low.

Example:

Estimated system power: 610W

PSU: 650W

Headroom: 40W

Display:

🟡 LOW POWER HEADROOM

"This PSU can technically power the system, but the available headroom is very low."

GREEN — GOOD

If headroom is healthy.

Example:

Estimated system power: 610W

PSU: 850W

Headroom: 240W

Display:

🟢 GOOD PSU HEADROOM

"Your PSU provides 240W of additional capacity."

BLUE/GREEN — EXCELLENT

If there is substantial headroom.

Example:

Estimated system power: 610W

PSU: 1000W

Headroom: 390W

Display:

🟢 EXCELLENT HEADROOM

"Your system has substantial power headroom for transient loads and future upgrades."

7. PSU RECOMMENDATION

The system should automatically recommend a PSU.

Example:

Estimated system power:

610W

Recommended PSU:

750W minimum

850W recommended

1000W for future upgrades

Display:

"Recommended PSU: 850W 80+ Gold"

Also show alternative PSUs from the database.

8. CASE COMPATIBILITY

Do physical compatibility checks.

GPU

Compare:

GPU length

against:

Case maximum GPU length

Example:

GPU:

340mm

Case clearance:

330mm

Display:

🔴 GPU DOES NOT FIT

"GPU length is 340mm but the case supports GPUs up to 330mm."

If:

GPU = 320mm

Case = 330mm

Display:

🟢 GPU FITS

Available clearance:

10mm

9. CPU COOLER COMPATIBILITY

Compare:

CPU cooler height

against:

Case maximum CPU cooler height.

For AIO coolers:

Check:

Radiator size

against:

Case radiator support.

Example:

Cooler:

360mm AIO

Case:

Maximum top radiator:

240mm

Display:

🔴 COOLER NOT SUPPORTED

10. MOTHERBOARD / CASE COMPATIBILITY

Check:

Motherboard form factor

against:

Case supported form factors.

Examples:

ATX motherboard + ATX case → compatible

Micro-ATX motherboard + ATX case → compatible

ATX motherboard + Mini-ITX case → incompatible

11. RAM COMPATIBILITY

Check:

DDR4 vs DDR5

Motherboard RAM generation

RAM frequency support

Number of RAM modules

Maximum motherboard capacity

Example:

Motherboard:

DDR5

Selected RAM:

DDR4

Display:

🔴 INCOMPATIBLE RAM

12. CPU / MOTHERBOARD

Check:

CPU socket

against:

Motherboard socket.

Example:

CPU:

AM5

Motherboard:

AM4

Display:

🔴 CPU / MOTHERBOARD INCOMPATIBLE

Explain why.

13. LIVE BUILD ANALYZER

The right-side analyzer should continuously show:

POWER

Estimated Power:

610W

Selected PSU:

850W

Headroom:

240W

Headroom:

28%

Status:

🟢 Excellent

PHYSICAL COMPATIBILITY

CPU:

🟢 Compatible

Motherboard:

🟢 Compatible

RAM:

🟢 Compatible

GPU:

🟢 Fits

Cooler:

🟢 Fits

PSU:

🟢 Good

Case:

🟢 Compatible

14. MOTHERBOARD CONNECTIVITY PANEL

Create a dedicated "Connectivity & Expansion" section.

Display the motherboard's complete connectivity.

Example:

NETWORK

Wi-Fi:

Wi-Fi 7

Bluetooth:

5.4

LAN:

2.5Gb Ethernet

USB

USB-A 2.0:

2

USB-A 3.2:

4

USB-C:

2

DISPLAY

HDMI:

1

DisplayPort:

1

STORAGE

M.2:

3 total

Used:

2

Available:

1

SATA:

6 total

Used:

2

Available:

4

MEMORY

RAM slots:

4

Used:

2

Available:

2

Maximum:

192GB

PCIe

PCIe x16:

2

Used:

1

Available:

1

PCIe x1:

2

Available:

2

15. EXPANSION HEADROOM

Calculate remaining expansion capacity.

Example:

M.2:

2 / 3 used

1 available

SATA:

2 / 6 used

4 available

RAM:

2 / 4 used

2 available

PCIe:

1 / 2 used

1 available

Show a visual expansion dashboard.

16. BUILD POWER HEADROOM

Also show power headroom separately from PSU status.

Example:

Estimated system:

610W

PSU:

850W

Used:

72%

Available:

28%

Use a circular or horizontal gauge.

17. BENCHMARK SECTION

Create an estimated benchmark section.

Do NOT claim these are real measurements.

Clearly label:

"Estimated Performance"

Include:

CPU

Cinebench 2024 Single Core

Cinebench 2024 Multi Core

Geekbench 6 Single

Geekbench 6 Multi

GPU

3DMark Time Spy

3DMark Steel Nomad

Unigine Superposition

GAMING

Show estimated FPS for:

Cyberpunk 2077
GTA V
Red Dead Redemption 2
Forza Horizon
Counter-Strike 2
Valorant
Fortnite
Call of Duty
Hogwarts Legacy

Resolutions:

1080p

1440p

4K

Quality:

Low

Medium

High

Ultra

Ray Tracing:

ON/OFF

Upscaling:

Native

DLSS

FSR

XeSS

The benchmark engine should use stored reference data and scaling factors rather than pretending to run actual benchmarks.

18. FINAL BUILD SUMMARY

Create a beautiful final summary.

Example:

YOUR BUILD

Ryzen 7 9700X

RTX 5070

32GB DDR5-6000

B850 Wi-Fi motherboard

1TB NVMe

850W Gold PSU

240mm AIO

ATX case

PERFORMANCE

Gaming:

9.2 / 10

Productivity:

8.8 / 10

POWER

Estimated:

490W

PSU:

850W

Headroom:

360W

Status:

Excellent

EXPANSION

RAM:

2 slots available

M.2:

1 slot available

SATA:

4 ports available

PCIe:

1 slot available

CONNECTIVITY

Wi-Fi:

6E

Bluetooth:

5.3

LAN:

2.5Gbps

USB:

7 total

USB-C:

1

19. BUILD SCORE

Create a score out of 100 based on:

Performance

Compatibility

Power headroom

Thermals

Expansion

Value

Upgradeability

Example:

BUILD SCORE

91 / 100

Performance: 94

Compatibility: 100

Power: 92

Thermals: 88

Expansion: 90

Value: 85

20. SMART WARNINGS

Warnings should be contextual.

Examples:

"⚠ Your GPU is 320mm and the case supports 325mm. Only 5mm clearance remains."

"⚠ Your PSU has only 6% power headroom."

"✓ Your PSU has 31% available capacity."

"✓ You have 2 unused M.2 slots."

"✓ Your motherboard supports Wi-Fi 7."

"⚠ All four RAM slots are occupied. Future RAM upgrades will require replacing existing modules."

21. SMART RECOMMENDATIONS

If a selected component creates a problem, recommend alternatives.

Example:

User selects:

450W PSU

System requirement:

610W

Display:

"450W PSU is insufficient."

Then show:

Recommended:

650W — Minimum

750W — Recommended

850W — Recommended for upgrades

Allow the user to click an alternative and automatically replace the PSU.

22. COMPONENT CARDS

Every component card should display relevant information.

GPU card:

RTX 5070

12GB GDDR7

250W

300mm

Recommended PSU: 650W

₹XX,XXX

CPU card:

Ryzen 7 9700X

8C / 16T

65W

AM5

₹XX,XXX

PSU card:

850W

80+ Gold

ATX 3.1

12V-2x6

₹XX,XXX

23. FILTERING

Allow users to filter components by:

Price

Brand

Performance

Power

Generation

Compatibility

Availability

Form factor

Specifications

Example:

GPU filters:

NVIDIA

AMD

VRAM

Power

Price

Length

24. DATABASE ARCHITECTURE

Use Supabase/PostgreSQL.

Create separate tables:

components

cpus

gpus

motherboards

ram

storage

psus

coolers

cases

fans

benchmarks

builds

build_components

compatibility_rules

Each specialized component table should contain its own technical specifications.

Do NOT duplicate component specifications throughout the frontend.

25. COMPATIBILITY ENGINE ARCHITECTURE

Create a dedicated service:

compatibilityEngine

Functions:

checkCPU()
checkMotherboard()
checkRAM()
checkGPU()
checkPSU()
checkCase()
checkCooler()
checkStorage()

Return structured results:

{
status: "compatible",
severity: "success",
message: "GPU fits inside the selected case.",
details: "320mm GPU / 330mm clearance"
}

Possible statuses:

compatible

warning

incompatible

26. POWER ENGINE ARCHITECTURE

Create:

powerEngine

Functions:

calculateCPU()
calculateGPU()
calculateMotherboard()
calculateRAM()
calculateStorage()
calculateCooling()
calculateSystemPower()
calculatePSUHeadroom()
recommendPSU()

Do not place these calculations directly inside React components.

27. UI STRUCTURE

Main navigation:

Home

Build PC

Components

Benchmarks

Compare Builds

My Builds

28. COMPONENT DETAIL PAGE

When the user clicks a component, show:

Image

Price

Specifications

Power

Compatibility

Benchmarks

Ports / connectivity where applicable

Physical dimensions

Recommended pairings

29. BUILD VISUALIZATION

Show the final PC configuration visually.

Display:

Case

GPU

RAM

Motherboard

CPU cooler

Fans

Use actual component images when available.

If full 3D rendering is practical, use Three.js / React Three Fiber.

Otherwise use a polished layered 2D visualization.

30. IMPORTANT UX PRINCIPLE

The application should NEVER simply say:

"Compatible"

Instead explain WHY.

Example:

🟢 GPU Compatible

"GPU length: 320mm"

"Case clearance: 350mm"

"Available clearance: 30mm"

Similarly:

🟢 PSU Compatible

"Estimated system load: 490W"

"PSU capacity: 750W"

"Available headroom: 260W"

"Headroom: 34.6%"

This explanation is one of the main selling points of the application.

31. DATA ACCURACY

All benchmark, power and thermal values must be clearly identified as estimates unless they are explicitly stored as measured benchmark data.

Use:

"Estimated"

"Reference Benchmark"

"Calculated Power"

"Estimated Thermal"

Do not falsely claim that the website physically benchmarked the user's PC.

32. FINAL GOAL

The final application should allow a user to go from:

"I want to build a PC"

to:

"I selected all my components and now I know:

✓ Everything fits

✓ CPU and motherboard are compatible

✓ RAM is compatible

✓ GPU fits the case

✓ Cooler fits the case

✓ PSU is powerful enough

✓ I have 250W of power headroom

✓ My motherboard has Wi-Fi 7

✓ I have 3 M.2 slots and 1 remaining

✓ I have 2 RAM slots remaining

✓ I have 8 USB ports

✓ My estimated gaming performance is X FPS

✓ My estimated benchmark score is X

✓ My final build score is 92/100

✓ I can see what the final PC will look like"

Make this the central experience of the website.

Prioritize the PC Builder + Live Analyzer + Compatibility + Power Headroom + Motherboard Connectivity + Case Fit systems above decorative features.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/c382c636-62b6-41f0-9e89-15c6d515c181).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
