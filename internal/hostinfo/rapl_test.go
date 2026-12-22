package hostinfo

import (
	"os"
	"testing"
	"testing/synctest"
	"time"
)

func TestPlatformPower(t *testing.T) {
	const zone = "sys/class/powercap/intel-rapl:1/"
	r := &Reader{Root: tree(t, map[string]string{
		"sys/class/powercap/intel-rapl:0/name":      "package-0",
		"sys/class/powercap/intel-rapl:0/energy_uj": "90000000",
		zone + "name":      "psys",
		zone + "energy_uj": "180366710745",
	})}
	set := func(value string) {
		if err := os.WriteFile(r.path(zone+"energy_uj"), []byte(value), 0600); err != nil {
			t.Error(err)
		}
	}
	synctest.Test(t, func(t *testing.T) {
		go func() {
			time.Sleep(100 * time.Millisecond)
			set("180370510745")
		}()
		want := Sensor{Chip: "intel-rapl", Label: "PSYS", Kind: "power", Unit: "W", Value: 15.2}
		for range 2 {
			if got := r.Sensors(); len(got) != 1 || got[0] != want {
				t.Fatalf("first and cached reading: %+v", got)
			}
		}
		time.Sleep(10 * time.Second)
		set("180520510745")
		if got := r.Chassis().Sensors; len(got) != 1 || got[0].Value != 15 {
			t.Fatalf("next reading: %+v", got)
		}
		for _, value := range []string{"1", "invalid", "-1", "0"} {
			set(value)
			if got := r.Sensors(); len(got) != 0 {
				t.Fatalf("stalled, reset or unreadable counter %q: %+v", value, got)
			}
		}
	})
}

func TestPlatformPowerSources(t *testing.T) {
	const zone = "sys/class/powercap/intel-rapl:0/"
	r := &Reader{Root: tree(t, map[string]string{
		zone + "name": "package-0", zone + "energy_uj": "1000000",
	})}
	if got := r.Sensors(); len(got) != 0 || !r.psys.at.IsZero() {
		t.Fatalf("CPU package used for platform: %+v", got)
	}
	r.Root = tree(t, map[string]string{
		zone + "name": "psys", zone + "energy_uj": "1000000",
		"sys/class/hwmon/hwmon0/power1_input": "21000000",
	})
	if got := r.Sensors(); len(got) != 1 || got[0].Value != 21 || !r.psys.at.IsZero() {
		t.Fatalf("hwmon should take precedence: %+v", got)
	}
}
