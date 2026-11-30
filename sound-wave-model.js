(() => {
  'use strict';

  const speed = .1;
  const pulseLength = 2.4;
  const amplitude = .0085;
  const envelopeRate = Math.PI / pulseLength;
  const angularFrequency = 2 * Math.PI / .8;
  const derivativeBound = amplitude * (envelopeRate + angularFrequency);

  function sign(direction) {
    return direction === 'reverse' ? -1 : 1;
  }

  function arrival(x, direction = 'forward') {
    return (direction === 'reverse' ? 1 - x : x) / speed;
  }

  function wavefront(time, direction = 'forward') {
    const distance = Math.max(0, Math.min(1, speed * time));
    return direction === 'reverse' ? 1 - distance : distance;
  }

  function pulse(age) {
    if (age <= 0 || age >= pulseLength) return 0;
    const envelope = Math.sin(envelopeRate * age) ** 2;
    return amplitude * envelope * Math.sin(angularFrequency * age);
  }

  function sourceDisplacement(time, direction = 'forward') {
    return sign(direction) * pulse(time) || 0;
  }

  function displacement(x, time, direction = 'forward') {
    return sign(direction) * pulse(time - arrival(x, direction)) || 0;
  }

  function compression(x, time, direction = 'forward') {
    const age = time - arrival(x, direction);
    if (age <= 0 || age >= pulseLength) return 0;
    const envelope = Math.sin(envelopeRate * age) ** 2;
    const envelopeDerivative = envelopeRate * Math.sin(2 * envelopeRate * age);
    const pulseDerivative = amplitude * (
      envelopeDerivative * Math.sin(angularFrequency * age) +
      envelope * angularFrequency * Math.cos(angularFrequency * age)
    );
    // Compression is the negative spatial displacement gradient, normalized for display.
    // Reversing direction flips both displacement and the derivative of retarded time.
    return pulseDerivative / derivativeBound;
  }

  window.WeduSoundModel = Object.freeze({
    duration: 12,
    defaultMarker: .46,
    sensors: Object.freeze({ A: .24, B: .62 }),
    wavefront,
    displacement,
    compression,
    arrival,
    sourceDisplacement
  });
})();
