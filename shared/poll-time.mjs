export function resolvePollInstant(value, zone, label) {
  let formatter;
  try {
    formatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, calendar: 'iso8601', numberingSystem: 'latn',
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    });
  } catch { throw new Error('Enter a valid time zone, such as America/New_York.'); }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value))) {
    return new Date(value).toISOString();
  }
  const target = Date.parse(value + ':00Z');
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) || !Number.isFinite(target) || new Date(target).toISOString().slice(0,16)!==value) {
    throw new Error('Choose a date and time for ' + label + '.');
  }
  const wallTime = instant => {
    const parts = Object.fromEntries(formatter.formatToParts(instant).map(({type,value})=>[type,value]));
    return Date.parse(parts.year+'-'+parts.month+'-'+parts.day+'T'+parts.hour+':'+parts.minute+':00Z');
  };
  const offsets = new Set([-36,0,36].map(hours=>{
    const sample = target + hours * 3600000;
    return wallTime(sample)-sample;
  }));
  const matches = [...offsets].map(offset=>target-offset).filter(instant=>wallTime(instant)===target);
  if (matches.length!==1) throw new Error(label + ' falls in a daylight-saving clock change. Choose a different time.');
  return new Date(matches[0]).toISOString();
}
