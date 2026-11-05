package com.mittimoney.distribution.domain;

/** Returns accrue daily (see the earnings module); distributions carry only exit proceeds. */
public enum DistributionType {
    /** Sale proceeds paid out when the asset is sold and the SPV is wound up. */
    EXIT
}
