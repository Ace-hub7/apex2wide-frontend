export function ballotRows(question) {
  return question.options.map((name,index)=>{
    const details=question.optionDetails?.[index];
    return {
      key:question.optionIds?.[index] ?? index,
      // Saved ballots and tallies use the one-based position in the published question.
      value:index+1,
      name,
      layout:details?.layout,
      image:question.kind==='track' && !details?.image?.startsWith('/track-thumbnails/') ? null : details?.image,
      className:details?.className,
      votes:question.totals?.[index] ?? 0,
    };
  });
}
