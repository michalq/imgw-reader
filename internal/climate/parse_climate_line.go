package climate

import (
	"fmt"
	"strconv"
	"strings"

	"golang.org/x/text/encoding/charmap"
)

const (
	NSP   = iota // Kod stacji
	POST         // Nazwa stacji
	ROK          // Rok
	MC           // Miesiąc
	DZ           // Dzień
	TMAX         // Maksymalna dobowa temperatura powietrza [°C]
	WTMAX        // Status pomiaru TMAX
	TMIN         // Minimalna dobowa temperatura powietrza [°C]
	WTMIN        // Status pomiaru TMIN
	STD          // Średnia dobowa temperatura powietrza [°C]
	WSTD         // Status pomiaru STD
	TMNG         // Minimalna dobowa temperatura powietrza przy gruncie [°C]
	WTMNG        // Status pomiaru TMNG
	SMDB         // Suma dobowa opadu [mm]
	WSMDB        // Status pomiaru SMDB
	ROOP         // Rodzaj opadu [S/W/ ]
	PKSN         // Wysokość pokrywy śnieżnej [cm]
	WPKSN        // Status pomiaru PKSN
	RWSN         // Równoważnik wodny śniegu [mm/cm]
	WRWSN        // Status pomiaru RWSN
	USL          // Usłonecznienie [godziny]
	WUSL         // Status pomiaru USL
	DESZ         // Czas trwania opadu deszczu [godziny]
	WDESZ        // Status pomiaru DESZ
	SNEG         // Czas trwania opadu śniegu [godziny]
	WSNEG        // Status pomiaru SNEG
	DISN         // Czas trwania opadu deszczu ze śniegiem [godziny]
	WDISN        // Status pomiaru DISN
	GRAD         // Czas trwania gradu [godziny]
	WGRAD        // Status pomiaru GRAD
	MGLA         // Czas trwania mgły [godziny]
	WMGLA        // Status pomiaru MGLA
	ZMGL         // Czas trwania zamglenia [godziny]
	WZMGL        // Status pomiaru ZMGL
	SADZ         // Czas trwania sadzi [godziny]
	WSADZ        // Status pomiaru SADZ
	GOLO         // Czas trwania gołoledzi [godziny]
	WGOLO        // Status pomiaru GOLO
	ZMNI         // Czas trwania zamieci śnieżnej niskiej [godziny]
	WZMNI        // Status pomiaru ZMNI
	ZMWS         // Czas trwania zamieci śnieżnej wysokiej [godziny]
	WZMWS        // Status pomiaru ZMWS
	ZMET         // Czas trwania zmętnienia [godziny]
	WZMET        // Status pomiaru ZMET
	FF10         // Czas trwania wiatru >=10m/s [godziny]
	WFF10        // Status pomiaru FF10
	FF15         // Czas trwania wiatru >15m/s [godziny]
	WFF15        // Status pomiaru FF15
	BRZA         // Czas trwania burzy [godziny]
	WBRZA        // Status pomiaru BRZA
	ROSA         // Czas trwania rosy [godziny]
	WROSA        // Status pomiaru ROSA
	SZRO         // Czas trwania szronu [godziny]
	WSZRO        // Status pomiaru SZRO
	DZPS         // Wystąpienie pokrywy śnieżnej  [0/1]
	WDZPS        // Status pomiaru DZPS
	DZBL         // Wystąpienie błyskawicy  [0/1]
	WDZBL        // Status pomiaru DZBL
	SGR          // Stan gruntu [Z/R]
	IZD          // Izoterma dolna [cm]
	WIZD         // Status pomiaru IZD
	IZG          // Izoterma górna [cm]
	WIZG         // Status pomiaru IZG
	AKTN         // Aktynometria  [J/cm2]
	WAKTN        // Status pomiaru AKTN
)

func ParseClimateLine(l []string) (*Daily, error) {
	year, err := strconv.Atoi(l[ROK])
	if err != nil {
		return nil, fmt.Errorf("error parsing year: %w [%+v]", err, l)
	}
	month, err := strconv.Atoi(l[MC])
	if err != nil {
		return nil, fmt.Errorf("error parsing month: %w", err)
	}
	day, err := strconv.Atoi(l[DZ])
	if err != nil {
		return nil, fmt.Errorf("error parsing day: %w", err)
	}
	maxTemp, err := parseFloat(l[TMAX])
	if err != nil {
		return nil, fmt.Errorf("error parsing maxTemp: %w", err)
	}
	minTemp, err := parseFloat(l[TMIN])
	if err != nil {
		return nil, fmt.Errorf("error parsing minTemp: %w", err)
	}
	avgTemp, err := parseFloat(l[STD])
	if err != nil {
		return nil, fmt.Errorf("error parsing avgTemp: %w", err)
	}
	minGroungTemp, err := parseFloat(l[TMNG])
	if err != nil {
		return nil, fmt.Errorf("error parsing minGroungTemp: %w", err)
	}
	precipitationMm, err := parseFloat(l[SMDB])
	if err != nil {
		return nil, fmt.Errorf("error parsing precipitation: %w, (%+v)", err, l[SMDB])
	}
	snowHeightCm, err := parseFloat(l[PKSN])
	if err != nil {
		return nil, fmt.Errorf("error parsing snowHeight: %w", err)
	}
	insolationH, err := parseFloat(l[USL])
	if err != nil {
		return nil, fmt.Errorf("error parsing insolation: %w", err)
	}

	stationName, err := charmap.Windows1250.NewDecoder().
		Bytes([]byte(strings.TrimSpace(l[POST])))
	if err != nil {
		return nil, fmt.Errorf("error parsing win1250 ecoded string: %w", err)
	}

	return &Daily{
		StationId:           l[0],
		StationName:         string(stationName),
		Year:                year,
		Month:               month,
		Day:                 day,
		MaxTemp:             float32(maxTemp),
		MaxTempStatus:       MeasurementStatus(l[WTMAX]),
		MinTemp:             float32(minTemp),
		MinTempStatus:       MeasurementStatus(l[WTMIN]),
		AvgTemp:             float32(avgTemp),
		AvgTempStatus:       MeasurementStatus(l[WSTD]),
		MinGroundTemp:       float32(minGroungTemp),
		MinGroundTempStatus: MeasurementStatus(l[WTMNG]),
		Precipitation:       float32(precipitationMm),
		PrecipitationStatus: MeasurementStatus(l[WSMDB]),
		PrecipitationType:   PrecipitationType(l[ROOP]),
		SnowDepthCm:         float32(snowHeightCm),
		SnowDepthStatus:     MeasurementStatus(l[WPKSN]),
		HailDurationH:       0,
		InsolationH:         float32(insolationH),
		InsolationHStatus:   MeasurementStatus(l[WUSL]),
	}, nil
}
