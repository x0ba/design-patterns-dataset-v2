// Reference implementations for reproducible offline trials. These edit source
// files using the same patch contract as the model, never screenshot overlays.
const comparison = `    const plans = React.Children.toArray(childrenWithProps).map(child => child.props);
    const details = plans.map(plan => React.Children.toArray(plan.children));
    const cell = {padding:"13px 16px", borderBottom:"1px solid #dce2eb"};
    const price = Object.assign({}, cell, {fontSize:20, fontWeight:600});
    return (
      <div className="react-pricing-table" style={{padding:20, overflowX:"auto"}}>
        <table aria-label="Compare subscription plans" style={{width:"100%", minWidth:740, tableLayout:"fixed", textAlign:"center", borderCollapse:"collapse", fontSize:14}}>
          <thead>
            <tr>{plans.map(plan =>
              <th key={plan.title} scope="col" style={{borderBottom:"1px solid #dce2eb", padding:18, fontSize:19, background:plan.highlighted ? plan.highlightColor : "#f4f6fa", color:plan.highlighted ? "#fff" : "#475568"}}>
                {plan.title}
              </th>
            )}</tr>
          </thead>
          <tbody>
            <tr>{plans.map(plan => <td key={plan.title} style={price}>{plan.priceText}</td>)}</tr>
            {details[0].map((row, i) =>
              <tr key={i} style={{background:i%2 ? "#fff" : "#f8fafc"}}>
                {plans.map((plan,j) => {
                  const detail = details[j][i].props;
                  return <td key={plan.title} style={cell} className={detail.strikethrough ? "text-line-through" : ""}>{detail.children}</td>;
                })}
              </tr>
            )}
            <tr>{plans.map(plan =>
              <td key={plan.title} style={cell}>
                {plan.shouldDisplayButton && <button type="button" onClick={plan.onClick} className={plan.buttonClass || "button-submit"} style={{background:plan.highlightColor, padding:"0 22px", borderRadius:4}}>{plan.buttonText}</button>}
              </td>
            )}</tr>
          </tbody>
        </table>
      </div>
    );`
const cards = `    return (
      <div className="react-pricing-table">
        <div className="Grid">{childrenWithProps}</div>
      </div>
    );`
const css = {
  'Underline only':
    'border:0!important;border-bottom:2px solid currentColor!important;border-radius:0!important;background:transparent!important',
  Outlined:
    'border:1px solid currentColor!important;background:transparent!important',
  'Borderless inline': 'border:0!important;background:transparent!important',
  Filled: 'border:0!important;background:rgba(128,145,172,.2)!important',
}
export function recipe(spec, before) {
  const patches = []
  for (const {
    key,
    to: [value],
  } of spec.interventions) {
    if (key === 'presentation') {
      const table = value === 'Comparison table'
      patches.push({
        file: 'src/PricingTable.js',
        find: table ? cards : comparison,
        text: table ? comparison : cards,
      })
    } else if (key === 'recommendation') {
      const active =
        '          highlighted\n          onClick={this.submit}\n          buttonText="SIGN UP"\n          title="BASIC"'
      const neutral = active.slice(active.indexOf('\n') + 1)
      patches.push({
        file: 'examples/Example.js',
        find: value === 'None' ? active : neutral,
        text: value === 'None' ? neutral : active,
      })
    } else if (key === 'style') {
      const { field, fields, card } = before.evidence
      const file = spec.source.route.split(/[?#]/)[0].slice(1) || 'index.html'
      if (spec.region.id === 'card') {
        if (!card?.path || /[{}<]/.test(card.path))
          throw Error('Could not isolate one card. Use the project AI model.')
        const styles = {
          Elevated: 'box-shadow:0 6px 20px rgba(20,35,65,.25)!important',
          Outlined: 'border:1px solid currentColor!important',
          Filled: 'background:rgba(128,145,172,.2)!important',
          Borderless: '',
        }
        patches.push({
          file,
          find: '</head>',
          text:
            '<style>\n' +
            card.path +
            '{border-color:transparent!important;box-shadow:none!important;background:transparent!important;' +
            styles[value] +
            '}\n</style>\n</head>',
        })
        continue
      }
      if (!field || fields !== 1 || !field.path || /[{}<]/.test(field.path))
        throw Error('Could not isolate a single field. Use the project AI model.')
      patches.push({
        file,
        find: '</head>',
        text:
          '<style>\n' +
          field.path +
          '{' +
          css[value] +
          ';box-shadow:none!important;box-sizing:border-box!important;width:' +
          (field.box[2] - field.box[0]) +
          'px!important;max-width:100%!important;height:' +
          (field.box[3] - field.box[1]) +
          'px!important}\n</style>\n</head>',
      })
    } else throw Error('Unsupported recipe')
  }
  return patches
}
