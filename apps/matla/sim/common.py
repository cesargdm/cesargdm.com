from pathlib import Path

HERE = Path(__file__).parent
DATA = HERE / "data"
OUT = HERE / "out"
OUT.mkdir(exist_ok=True)
MUNS = {
    5: "Almoloya de Juárez",
    18: "Calimaya",
    27: "Chapultepec",
    51: "Lerma",
    54: "Metepec",
    55: "Mexicaltzingo",
    62: "Ocoyoacac",
    67: "Otzolotepec",
    72: "Rayón",
    73: "San Antonio la Isla",
    76: "San Mateo Atenco",
    87: "Temoaya",
    90: "Tenango del Valle",
    106: "Toluca",
    115: "Xonacatlán",
    118: "Zinacantepec",
}
