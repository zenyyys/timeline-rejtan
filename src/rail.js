// Use the current scroll range, even if layout rounding changed it since the last frame.
export function scrollIndex({scrollLeft,scrollWidth,clientWidth},count){
  const max=scrollWidth-clientWidth
  if(max<=0 || count<=1) return null
  const fraction=Math.min(1,Math.max(0,scrollLeft/max))
  return Math.round((count-1)*fraction)
}
