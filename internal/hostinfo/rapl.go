package hostinfo

import (
	"path/filepath"
	"sync"
	"time"
)

type platformPower struct {
	sync.Mutex
	path   string
	at     time.Time
	energy int64
	watts  float64
}

// PSYS measures the platform. Package and core counters overlap it.
func (r *Reader) platformWatts() (float64, bool) {
	zones, _ := filepath.Glob(r.path("sys/class/powercap/intel-rapl:*"))
	for _, zone := range zones {
		rel, _ := filepath.Rel(r.Root, zone)
		if r.read(rel+"/name") == "psys" {
			return r.samplePlatformPower(rel + "/energy_uj")
		}
	}
	return 0, false
}

func (r *Reader) samplePlatformPower(path string) (float64, bool) {
	p := &r.psys
	p.Lock()
	defer p.Unlock()

	energy, ok := r.readInt(path)
	if !ok || energy < 0 {
		p.path = ""
		return 0, false
	}
	now := time.Now()
	elapsed := now.Sub(p.at)
	// Prime once on first use, after a long gap, or if the counter wrapped or reset.
	if path != p.path || elapsed > time.Minute || energy < p.energy {
		p.path, p.at, p.energy = path, now, energy
		time.Sleep(250 * time.Millisecond)
		energy, ok = r.readInt(path)
		now = time.Now()
		elapsed = now.Sub(p.at)
	} else if elapsed < time.Second {
		// Concurrent dashboard and metrics requests share the same sample.
		return p.watts, p.watts > 0
	}
	if !ok || energy < p.energy {
		p.path = ""
		return 0, false
	}
	p.watts = float64(energy-p.energy) / 1e6 / elapsed.Seconds()
	p.at, p.energy = now, energy
	return p.watts, p.watts > 0
}
