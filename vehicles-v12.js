import {withFieldGear} from './field-gear.js';
import {expansionVehicles} from './catalog-expansion.js?v=52-future';
// Independently audited model-specific geometry, not derived from arbitrary AABB attachment points.
export const newVehicles={
  ...expansionVehicles,
  "tesla-model3-2018-open":{"label":"Tesla Model 3 2018","lamps":{"anchors":[[-0.556,0.65,2.0],[0.556,0.65,2.0]],"materials":[{"material":"Tesla_Front_Projector_L"},{"material":"Tesla_Front_Projector_R"}]},"extras":[],"doors":{},"wheel":true,"wheelChoices":["original","cream","sport","steel","gold","blue"],"wheelRatios":{"cream":1,"sport":1,"steel":1,"gold":1,"blue":1},"wheelWidthCap":1.0,"wheelKind":"civil","suspensionKeys":["FL","FR","RL","RR"],"noSuspension":true,"physicalService":true,"serviceRackOffset":1.32,"liftLayout":{"portraitRackOffset":1.3,"portraitElevation":0.28,"removedWheelOffset":0.72},"arSteerDegrees":33,"cloudLocalOnly":true},
  "classic-camper-van-vinish":{"label":"Кемпер с подъёмной крышей","lamps":{"anchors":[[-0.56,0.8,2.19],[0.56,0.8,2.19]],"materials":[{"material":"Lens_Bright","object":"Mesh_Body_16"}]},"extras":[],"doors":{},"wheel":true,"wheelChoices":["original","cream","steel","allterrain"],"wheelRatios":{"cream":1,"steel":1,"allterrain":1},"wheelWidthCap":1.0,"wheelKind":"civil","noSuspension":true,"arSteerDegrees":21,"cloudLocalOnly":true,"physicalService":true,"suspensionKeys":["FL","FR","RL","RR"],"serviceRackOffset":1.32},

  "shaman-8x8": {
    "label":"Шаман 8×8",
    "lamps":{
      "anchors":[[-0.918,1.418,3.135],[-0.722,1.418,3.135],[0.722,1.418,3.135],[0.918,1.418,3.135]],
      "materials":[{"material":"Projector"},{"material":"DRL"}]
    },
    "extras":["snowblower","lighttower","rack","cargo","light","flag","roofbox","aurora560"],
    "doors":{
      "Service_Door_FL":{"axis":[0,1,0],"deg":-75},
      "Service_Door_FR":{"axis":[0,1,0],"deg":75},
      "Service_Door_REAR":{"axis":[0,1,0],"deg":-103}
    },
    "wheel":true,
    "wheelChoices":["original","steel","allterrain","mud","mudplus","crawler","extreme","sand","beadlock"],
    "wheelKind":"trail",
    "suspensionKeys":["FL","FR","F2L","F2R","R2L","R2R","RL","RR"],
    "serviceRackOffset":2.37,
    "liftLayout":{"portraitRackOffset":2.37,"portraitElevation":0.08,"removedWheelOffset":0},
    "serviceCargo":{"x":0.337,"y":1.354,"z":-2.389,"platformOffset":[0,0.598,-0.746]},
    "mounts":{"front":[1.108,3.21],"rear":[1.19,-3.213],"panel":[1.635,-3.002],"roof":2.689,"width":2.25},
    "roof":{
      "x":0.65,"z":[-1.621,-0.009],"y":[2.689,2.689],"deck":2.821,"L":2.15,
      "kind":"trail","light":[0.713,2.689,1.416],"lightStand":0.13,"flag":[-0.795,2.689,-2.81]
    }
  },
  "toros-4x4": {
    "label":"Торос 4×4",
    "lamps":{
      "anchors":[[-0.919,1.764,2.13],[-0.711,1.764,2.13],[0.711,1.764,2.13],[0.919,1.764,2.13]],
      "materials":[{"material":"Projector"},{"material":"DRL"}]
    },
    "extras":["snowblower","bogtipper","rack","cargo","light","flag","roofbox","aurora560"],
    "doors":{
      "Service_Door_FL":{"axis":[0,1,0],"deg":-72},
      "Service_Door_FR":{"axis":[0,1,0],"deg":72},
      "Service_Door_REAR":{"axis":[0,1,0],"deg":-104}
    },
    "wheel":true,
    "wheelChoices":["original","steel","allterrain","mud","mudplus","crawler","extreme","sand","beadlock"],
    "wheelKind":"trail",
    "serviceRackOffset":2.87,
    "liftLayout":{"portraitRackOffset":2.87,"portraitElevation":0.08,"removedWheelOffset":0},
    "serviceCargo":{"x":0.337,"y":1.716,"z":-1.42,"platformOffset":[0,0.96,0.245]},
    "mounts":{"front":[1.031,2.234],"rear":[0.675,-2.2],"panel":[1.96,-1.986],"roof":2.964,"width":2.18},
    "roof":{
      "x":0.64,"z":[-1.35,0.22],"y":[2.964,2.964],"deck":3.099,"L":2.07,
      "kind":"trail","light":[0.65,2.964,0.82],"lightStand":0.13,"flag":[-0.8,2.964,-1.773]
    }
  },
  "taiga-4x4": {
    "label": "Тайга 4×4",
    "lamps": {
      "anchors": [
        [
          -0.644,
          0.945,
          2.418
        ],
        [
          0.644,
          0.945,
          2.418
        ]
      ],
      "materials": [
        {
          "material": "Projector"
        },
        {
          "material": "DRL"
        }
      ]
    },
    "extras": [
      "rooftent",
      "boattow",
      "rack",
      "rackspare",
      "cargo",
      "light",
      "flag",
      "roofbox",
      "aurora560",
      "winch",
      "plow",
      "trailer",
      "bullbar",
      "steelbumper",
      "spotlights",
      "recovery",
      "towhitch",
      "rearbumper",
      "teardrop",
      "expedition",
      "caravan"
    ],
    "doors": {
      "Service_Door_FL": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": -67
      },
      "Service_Door_FR": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": 67
      },
      "Service_Door_RL": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": -67
      },
      "Service_Door_RR": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": 67
      },
      "Service_Door_REAR": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": -100
      }
    },
    "stockSpareAxis": "Z",
    "wheel": true,
    "wheelChoices": [
      "original",
      "pajero-mt",
      "allterrain",
      "mud",
      "mudplus",
      "crawler",
      "extreme",
      "sand",
      "beadlock",
      "steel"
    ],
    "wheelRatios": {"pajero-mt":1.06},
    "wheelWidthCap": 1.2,
    "wheelKind": "trail",
    "mounts": {
      "front": [
        0.55,
        2.47
      ],
      "rear": [
        0.485,
        -2.445
      ],
      "panel": [
        1.163,
        -2.269
      ],
      "roof": 1.981,
      "width": 1.94
    },
    "roof": {
      "x": 0.56,
      "z": [
        -1.42,
        -0.19
      ],
      "y": [
        1.981,
        1.981
      ],
      "deck": 2.101,
      "L": 1.89,
      "kind": "trail",
      "light": [
        0.56,
        1.972,
        0.478
      ],
      "lightStand": 0.12,
      "flag": [
        -0.57,
        1.981,
        -2.041
      ]
    },
    "armorContact": {
      "f": [
        2.41,
        2.374
      ],
      "r": [
        -2.41,
        -2.374
      ]
    }
  },
  "tundra-6x6": {
    "label": "Тундра 6×6",
    "lamps": {
      "anchors": [[-0.746, 1.798, 2.688], [0.746, 1.798, 2.688]],
      "materials": [{"material": "Projector"}, {"material": "DRL"}]
    },
    "extras": ["snowblower", "rack", "cargo", "light", "flag", "roofbox", "aurora560"],
    "doors": {
      "Service_Door_FL": {"axis": [0, 1, 0], "deg": -74},
      "Service_Door_FR": {"axis": [0, 1, 0], "deg": 74},
      "Service_Door_REAR": {"axis": [0, 1, 0], "deg": -100}
    },
    "wheel": true,
    "wheelChoices": ["original", "steel", "allterrain", "mud", "mudplus", "crawler", "extreme", "sand", "beadlock"],
    "wheelKind": "trail",
    "wheelRatios": {"steel": 1, "allterrain": 1.02, "mud": 1.03, "mudplus": 1.04, "crawler": 1.03, "extreme": 1.04, "sand": 1.02, "beadlock": 1.02},
    "wheelWidthCap": 1.02,
    "suspensionKeys": ["FL", "FR", "R2L", "R2R", "RL", "RR"],
    "serviceRackOffset": 2.73,
    "liftLayout": {"portraitRackOffset": 2.73, "portraitElevation": 0.1, "removedWheelOffset": 0},
    "serviceCargo": {"x": 0.358, "y": 1.69, "z": -1.73},
    "mounts": {"front": [1.273, 2.733], "rear": [1.274, -2.955], "panel": [1.821, -2.869], "roof": 2.884, "width": 2.08},
    "roof": {
      "x": 0.64, "z": [0.401, 1.46], "y": [2.884, 2.884], "deck": 3.004, "L": 1.71,
      "kind": "trail", "light": [0.64, 2.884, 1.65], "lightStand": 0.13, "flag": [-0.64, 2.884, 0.14]
    }
  },
  "pajero-iv-adapted": {"label":"Pajero IV — Garage","pajeroWorkshop":true,"lamps":{"materials":[{"material":"Lens_Projector"},{"material":"Lens_Highbeam"}],"anchors":[[-0.657,0.804,2.147],[0.658,0.804,2.147]]},"extras":["rooftent","boattow","sleeper","rack","rackspare","cargo","light","flag","roofbox","aurora560","winch","plow","trailer","bullbar","steelbumper","spotlights","recovery","towhitch","rearbumper","teardrop","expedition","caravan"],"doors":{"Service_Door_FL":{"axis":[0,1,0],"deg":-65},"Service_Door_FR":{"axis":[0,1,0],"deg":65},"Service_Door_RL":{"axis":[0,1,0],"deg":-65},"Service_Door_RR":{"axis":[0,1,0],"deg":65},"Service_Door_REAR":{"axis":[0,1,0],"deg":-100}},"stockSpareAxis":"Z","noSuspension":true,
    "spareMount":{"panelZ":-2.055,"flangeZ":-2.175,"centerY":1.09,"minY":0.695},
    "serviceCargo":{"x":0.255,"y":0.632,"z":-1.56,"scale":0.82},
    "serviceRackOffset":1.83,
    "wheel":true,"wheelChoices":["original","pajero-mt","pajero-road","allterrain","mud","mudplus","crawler","extreme","sand","beadlock","steel"],"wheelRatios":{"pajero-mt":1.1,"allterrain":1.07,"mud":1.13,"mudplus":1.18,"crawler":1.2,"extreme":1.24,"sand":1.09,"beadlock":1.1,"steel":1},"wheelWidthCap":1.38,"wheelKind":"trail","mounts":{"front":[0.52,2.39],"rear":[0.48,-2.19],"panel":[1.12,-2.19],"roof":1.822,"width":1.86},"roof":{"x":0.52,"z":[-1.25,-0.25],"y":[1.82,1.804],"rail":true,"deck":1.89,"L":1.65,"kind":"trail","light":[0.47,1.713,0.24],"lightStand":0.1,"flag":[-0.52,1.806,-1.64]},"armorContact":{"f":[2.327,2.259],"r":[-2.164,-2.118]}},
  "pajero-iv-studio": {"label":"Pajero IV — Студия","lamps":{"anchors":[[-0.712,0.916,2.31],[0.712,0.916,2.31]],"materials":[{"material":"Projector glass","object":"Projector"}]},"extras":["rooftent","boattow","roofbox","aurora560","rack","rackspare","towhitch","trailer","teardrop","expedition","caravan"],"doors":{},"wheel":true,"wheelChoices":["original","pajero-mt","allterrain","mud","mudplus","crawler","steel","beadlock"],"wheelRatios":{"pajero-mt":1.06,"allterrain":1.04,"mud":1.06,"mudplus":1.07,"crawler":1.07,"steel":1,"beadlock":1.04},"wheelWidthCap":1.0,"wheelKind":"trail","mounts":{"front":[0.55,2.41],"rear":[0.48,-2.21],"panel":[1.08,-2.21],"roof":1.856,"width":1.85},"roof":{"x":0.52,"z":[-1.25,-0.25],"y":[1.91,1.9],"rail":true,"deck":1.99,"L":1.68,"kind":"trail"},"stockSpareAxis":"Z","noSuspension":true},
 "uaz-390995-combi-original":{"label":"УАЗ-390995 Буханка — мастерская","lamps":{"anchors":[[-0.575,1.02,2.117],[0.575,1.02,2.117]],"materials":[{"material":"Projector glass","object":"UAZ_Fascia_Projector_glass"}]},"extras":["roofbox","rack","rackspare","towhitch","trailer","teardrop"],"doors":{},"wheel":true,"wheelChoices":["original","steel","allterrain","mud","beadlock"],"wheelRatios":{"steel":1,"allterrain":1.02,"mud":1.04,"beadlock":1.02},"wheelWidthCap":1.0,"wheelKind":"trail","mounts":{"front":[0.622,2.179],"rear":[0.54,-2.216],"panel":[1.25,-2.13],"roof":2.065,"width":1.68},"roof":{"x":0.72,"z":[-1.4,-0.2],"y":[1.989,1.99],"footCorners":[[1.9973,1.99744,1.98019,1.98035],[1.99787,1.99781,1.98084,1.98077]],"deck":2.145,"L":1.9,"kind":"trail"},"armorContact":{"f":[2.1,2.1],"r":[-2.048,-2.048]},"noSuspension":true},
 "niva-legend-2021-original":{"label":"Lada Niva Legend — мастерская","lamps":{"anchors":[[-0.615,0.774,1.76],[0.615,0.774,1.76]],"materials":[{"material":"Projector glass","object":"Niva_Fascia_Projector_glass"}]},"extras":["roofbox","rack","rackspare","towhitch","trailer","teardrop"],"doors":{},"wheel":true,"wheelChoices":["original","steel","allterrain","mud","beadlock"],"wheelRatios":{"steel":1,"allterrain":1.02,"mud":1.04,"beadlock":1.02},"wheelWidthCap":1.0,"wheelKind":"trail","mounts":{"front":[0.565,1.805],"rear":[0.49,-1.8],"panel":[0.9,-1.8],"roof":1.642,"width":1.675},"roof":{"x":0.59,"z":[-1,-0.22],"y":[1.615,1.616],"footCorners":[[1.61926,1.62134,1.61016,1.61265],[1.62167,1.61893,1.61425,1.61141]],"deck":1.705,"L":1.4,"kind":"trail"},"armorContact":{"f":[1.65,1.65],"r":[-1.785,-1.785]},"noSuspension":true,"frontHingedHood":true},
 "transporter-t6-original":{"label":"Volkswagen Transporter T6 — мастерская","lamps":{"anchors":[[-0.7,0.932,2.351],[0.7,0.932,2.351]],"materials":[{"material":"Projector glass","object":"Body_Headlamp_Projector_glass"}]},"extras":["roofbox","rack","towhitch","trailer","teardrop","caravan"],"doors":{},"wheel":true,"wheelChoices":["original","cream","sport","steel","allterrain"],"wheelRatios":{"allterrain":1.02,"cream":1,"sport":1,"steel":1},"wheelWidthCap":1.0,"wheelKind":"civil","mounts":{"front":[0.56,2.42],"rear":[0.41,-2.4],"panel":[0.74,-2.38],"roof":1.99,"width":1.7},"roof":{"x":0.65,"z":[-1.5,-0.35],"y":[1.97,1.97],"footCorners":[[1.972,1.972,1.968,1.968],[1.971,1.971,1.967,1.967]],"deck":2.056,"L":1.8,"kind":"vip"},"stockSpareAxis":"Y","noSuspension":true},
  "hilux-2016-original": {"label": "Toyota Hilux 2016 — мастерская", "lamps": {"anchors":[[-0.688,1.060,2.555],[0.688,1.060,2.555]],"materials":[{"material":"Projector glass","object":"Body_Headlamp_Projector_glass"}]}, "extras": ["towhitch", "trailer", "teardrop", "expedition", "caravan"], "doors": {}, "wheel": true, "wheelChoices": ["original", "allterrain", "mud", "mudplus", "crawler", "steel", "beadlock"], "wheelRatios": {"allterrain": 1.04, "mud": 1.06, "mudplus": 1.07, "crawler": 1.07, "steel": 1, "beadlock": 1.04}, "wheelWidthCap": 1.0, "wheelKind": "trail", "mounts": {"front": [0.6, 2.6], "rear": [0.44, -2.60], "panel": [0.95, -2.455], "roof": 1.812, "width": 1.66}, "noSuspension": true},
  "pajero-iv-2011-remastered": {"label":"Pajero IV 2011 — обновлённый","lamps":{"anchors":[[-0.714,0.877,2.362],[0.714,0.877,2.362]],"materials":[{"material":"Projector glass","object":"Body_Headlamp_Projector_glass"}]},"extras":["roofbox","aurora560","rack","rackspare","towhitch","trailer","teardrop","expedition","caravan"],"doors":{},"wheel":true,"wheelChoices":["original","pajero-mt","allterrain","mud","mudplus","crawler","steel","beadlock"],"wheelRatios":{"pajero-mt":1.06,"allterrain":1.04,"mud":1.06,"mudplus":1.07,"crawler":1.07,"steel":1,"beadlock":1.04},"wheelWidthCap":1.0,"wheelKind":"trail","mounts":{"front":[0.55,2.41],"rear":[0.48,-2.21],"panel":[1.08,-2.21],"roof":1.856,"width":1.85},"roof":{"x":0.52,"z":[-1.25,-0.25],"y":[1.91,1.9],"rail":true,"deck":1.99,"L":1.68,"kind":"trail"},"stockSpareAxis":"Z","noSuspension":true},
  "pajero-iv-2011-original": {"label": "Pajero IV 2011 — мастерская", "lamps": {"anchors": [[-0.652, 0.851, 2.362], [0.651, 0.851, 2.362]], "materials": [{"material": "Projector glass", "object": "Body_Headlamp_Projector_glass"}]}, "extras": ["roofbox", "aurora560", "rack", "rackspare", "towhitch", "trailer", "teardrop", "expedition", "caravan"], "doors": {}, "wheel": true, "wheelChoices": ["original", "pajero-mt", "allterrain", "mud", "mudplus", "crawler", "steel", "beadlock"], "wheelRatios": {"pajero-mt": 1.06, "allterrain": 1.04, "mud": 1.06, "mudplus": 1.07, "crawler": 1.07, "steel": 1, "beadlock": 1.04}, "wheelWidthCap": 1.0, "wheelKind": "trail", "mounts": {"front": [0.55, 2.41], "rear": [0.48, -2.21], "panel": [1.08, -2.21], "roof": 1.861, "width": 1.85}, "roof": {"x": 0.52, "z": [-1.25, -0.25], "y": [1.913, 1.902], "rail": true, "deck": 1.995, "L": 1.68, "kind": "trail"}, "stockSpareAxis": "Z", "noSuspension": true},
  "soft-top-4x4": {
    "label": "Джип с мягкой крышей",
    "lamps": {
      "anchors": [
        [
          -0.635,
          0.9265,
          2.09466
        ],
        [
          0.635,
          0.9265,
          2.09466
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Vehicle_LED"
        },
        {
          "material": "Projector",
          "object": "Vehicle_Projector"
        }
      ]
    },
    "extras": [
      "towhitch",
      "trailer",
      "teardrop",
      "expedition",
      "caravan"
    ],
    "doors": {},
    "wheel": true,
    "wheelChoices": [
      "original",
      "allterrain",
      "mud",
      "mudplus",
      "crawler",
      "steel",
      "beadlock",
      "sand"
    ],
    "wheelRatios": {
      "allterrain": 1.06,
      "mud": 1.06,
      "mudplus": 1.06,
      "crawler": 1.06,
      "extreme": 1.06,
      "sand": 1.06,
      "beadlock": 1.06,
      "steel": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "trail",
    "mounts": {
      "front": [
        0.6,
        2.335
      ],
      "rear": [
        0.62,
        -2.33
      ],
      "panel": [
        1.137,
        -2.13
      ],
      "roof": 1.995,
      "width": 1.9
    },
    "armorContact": {
      "f": [
        2.335,
        2.335
      ],
      "r": [
        -2.15,
        -2.11
      ]
    },
    "stockSpareAxis": "Z",
    "noSuspension": true
  },
  "rock-crawler": {
    "label": "Скальный вездеход",
    "lamps": {
      "anchors": [
        [
          -0.15666,
          1.28,
          1.97
        ],
        [
          0.15666,
          1.28,
          1.97
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Vehicle_LED"
        }
      ]
    },
    "extras": [],
    "doors": {},
    "wheel": true,
    "wheelChoices": [
      "original",
      "allterrain",
      "mud",
      "mudplus",
      "crawler",
      "steel",
      "beadlock",
      "sand"
    ],
    "wheelRatios": {
      "allterrain": 1.0,
      "mud": 1.0,
      "mudplus": 1.0,
      "crawler": 1.0,
      "extreme": 1.0,
      "sand": 1.0,
      "beadlock": 1.0,
      "steel": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "trail",
    "stockSpareAxis": "Y",
    "noSuspension": true
  },
  "expedition-truck": {
    "label": "Экспедиционный грузовик",
    "lamps": {
      "anchors": [
        [
          -0.635,
          0.9365,
          2.09466
        ],
        [
          0.635,
          0.9365,
          2.09466
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Vehicle_LED"
        },
        {
          "material": "Projector",
          "object": "Vehicle_Projector"
        }
      ]
    },
    "extras": [],
    "doors": {},
    "wheel": true,
    "wheelChoices": [
      "original",
      "allterrain",
      "mud",
      "mudplus",
      "crawler",
      "steel",
      "beadlock",
      "sand"
    ],
    "wheelRatios": {
      "allterrain": 1.0,
      "mud": 1.0,
      "mudplus": 1.0,
      "crawler": 1.0,
      "extreme": 1.0,
      "sand": 1.0,
      "beadlock": 1.0,
      "steel": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "trail",
    "noSuspension": true
  },
  "retro-city-car": {
    "label": "Ретро-компакт",
    "lamps": {
      "anchors": [
        [
          -0.515,
          0.622,
          1.56632
        ],
        [
          0.515,
          0.622,
          1.56632
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Vehicle_LED"
        },
        {
          "material": "Bulb",
          "object": "Vehicle_Bulb"
        },
        {
          "material": "Projector",
          "object": "Vehicle_Projector"
        }
      ]
    },
    "extras": [
      "roofbox"
    ],
    "doors": {},
    "wheel": true,
    "wheelChoices": [
      "original",
      "cream",
      "sport",
      "steel",
      "gold",
      "blue"
    ],
    "wheelRatios": {
      "original": 1,
      "cream": 1,
      "sport": 1,
      "steel": 1,
      "gold": 1,
      "blue": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "roof": {
      "x": 0.4,
      "z": [
        -0.67,
        -0.23
      ],
      "y": [
        1.461,
        1.472
      ],
      "footCorners": [
        [
          1.471,
          1.474,
          1.444,
          1.447
        ],
        [
          1.481,
          1.47,
          1.457,
          1.457
        ]
      ],
      "deck": 1.58,
      "L": 1.15,
      "kind": "civil"
    },
    "noSuspension": true
  },
  "muscle-coupe": {
    "label": "Спортивное V8-купе",
    "lamps": {
      "anchors": [
        [
          -0.6175,
          0.718,
          2.33937
        ],
        [
          0.6175,
          0.718,
          2.33937
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Vehicle_LED"
        },
        {
          "material": "Projector",
          "object": "Vehicle_Projector"
        }
      ]
    },
    "extras": [],
    "doors": {},
    "wheel": true,
    "wheelChoices": [
      "original",
      "cream",
      "sport",
      "steel",
      "gold",
      "blue"
    ],
    "wheelRatios": {
      "original": 1,
      "cream": 1,
      "sport": 1,
      "steel": 1,
      "gold": 1,
      "blue": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "noSuspension": true
  },
  "hot-hatchback": {
    "label": "Спортивный хэтчбек",
    "lamps": {
      "anchors": [
        [
          -0.64,
          0.656,
          1.87082
        ],
        [
          0.64,
          0.656,
          1.87082
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Vehicle_LED"
        },
        {
          "material": "Projector",
          "object": "Vehicle_Projector"
        }
      ]
    },
    "extras": [
      "roofbox"
    ],
    "doors": {},
    "wheel": true,
    "wheelChoices": [
      "original",
      "cream",
      "sport",
      "steel",
      "gold",
      "blue"
    ],
    "wheelRatios": {
      "original": 1,
      "cream": 1,
      "sport": 1,
      "steel": 1,
      "gold": 1,
      "blue": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "roof": {
      "x": 0.42,
      "z": [
        -1.0,
        -0.4
      ],
      "y": [
        1.444,
        1.457
      ],
      "footCorners": [
        [
          1.443,
          1.448,
          1.438,
          1.443
        ],
        [
          1.463,
          1.455,
          1.459,
          1.45
        ]
      ],
      "deck": 1.58,
      "L": 1.2,
      "kind": "civil"
    },
    "noSuspension": true
  },
  "electric-luxury-fastback": {
    "label": "Электрический фастбэк",
    "lamps": {
      "anchors": [
        [
          -0.655,
          0.644,
          1.95241
        ],
        [
          0.655,
          0.644,
          1.95241
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Vehicle_LED"
        },
        {
          "material": "Projector",
          "object": "Vehicle_Projector"
        }
      ]
    },
    "extras": [],
    "doors": {
      "Front_Door": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": 62
      }
    },
    "wheel": true,
    "wheelChoices": [
      "original",
      "cream",
      "sport",
      "steel",
      "gold",
      "blue"
    ],
    "wheelRatios": {
      "original": 1,
      "cream": 1,
      "sport": 1,
      "steel": 1,
      "gold": 1,
      "blue": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "refinedDoor": {
      "hinge": [
        -0.1,
        0,
        0.1
      ],
      "axis": [
        0,
        1,
        0
      ],
      "deg": 62,
      "checkedFractions": [
        0,
        0.1,
        0.25,
        0.5,
        0.75,
        1
      ]
    },
    "noSuspension": true
  },
  "tipper-dump-truck": {
    "label": "Самосвал",
    "lamps": {
      "anchors": [
        [
          -1.04484,
          0.73523,
          3.81249
        ],
        [
          1.04484,
          0.73523,
          3.81249
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Body_LED"
        },
        {
          "material": "Projector",
          "object": "Body_Projector"
        }
      ]
    },
    "extras": [],
    "doors": {
      "Front_Door": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": 72
      }
    },
    "wheel": false,
    "wheelChoices": [
      "original"
    ],
    "wheelRatios": {
      "original": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "noSuspension": true
  },
  "flatbed-tow-truck": {
    "label": "Эвакуатор",
    "lamps": {
      "anchors": [
        [
          -0.87799,
          0.60024,
          3.61919
        ],
        [
          0.87799,
          0.60024,
          3.61919
        ]
      ],
      "materials": [
        {
          "material": "LED",
          "object": "Body_LED"
        },
        {
          "material": "Projector",
          "object": "Body_Projector"
        }
      ]
    },
    "extras": [],
    "doors": {
      "Front_Door": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": 72
      }
    },
    "wheel": false,
    "wheelChoices": [
      "original"
    ],
    "wheelRatios": {
      "original": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "noSuspension": true
  },
  "school-bus": {
    "label": "Школьный автобус",
    "lamps": {
      "anchors": [
        [
          -0.62,
          1.2,
          3.975
        ],
        [
          0.62,
          1.2,
          3.975
        ]
      ],
      "materials": [
        {
          "material": "Front_Lens",
          "object": "School_Bus_Front_Lens"
        }
      ]
    },
    "extras": [],
    "doors": {
      "Rear_Door": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": -100
      }
    },
    "wheel": false,
    "wheelChoices": [
      "original"
    ],
    "wheelRatios": {
      "original": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "noSuspension": true
  },
  "ambulance-van": {
    "label": "Скорая помощь",
    "lamps": {
      "anchors": [
        [
          -0.81033,
          0.93867,
          2.99507
        ],
        [
          0.81033,
          0.93867,
          2.99507
        ]
      ],
      "materials": [
        {
          "material": "Projector",
          "object": "Ambulance_Van_Projector"
        }
      ]
    },
    "extras": [],
    "doors": {
      "Front_Door": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": 62
      },
      "Rear_Door": {
        "axis": [
          0,
          1,
          0
        ],
        "deg": 88
      }
    },
    "wheel": true,
    "wheelChoices": [
      "original",
      "cream",
      "steel"
    ],
    "wheelRatios": {
      "original": 1,
      "cream": 1,
      "steel": 1
    },
    "wheelWidthCap": 1.0,
    "wheelKind": "road",
    "noSuspension": true
  }
};

for(const [name,model] of Object.entries(newVehicles))model.extras=withFieldGear(name,model.extras);
